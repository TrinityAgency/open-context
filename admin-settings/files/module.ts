import { defineModule, type Action, type ActionResult, type AdminModule, type Field, type Option, type Source, type Value } from './admin-types';
import { SETTINGS_LABELS, type SettingsLabels } from './labels';
import { sampleSettings } from './sample';

/** The settings live in one row with this id. */
export const SETTINGS_ID = 'shop';

export type SettingsOptions = {
  /**
   * Where the settings are kept: one row with the id "shop" and the keys listed in README.md. `get` reads it, `update`
   * saves it. Default: a sample row in memory, so a first look needs nothing.
   */
  source?: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<SettingsLabels>;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function settings(options: SettingsOptions = {}): AdminModule {
  const L: SettingsLabels = { ...SETTINGS_LABELS, ...options.labels };
  const source = options.source ?? sampleSettings();
  const option = (value: string, label: string): Option => ({ value, label });

  const general: readonly Field[] = [
    { key: 'storeName', label: L.fieldStoreName, kind: 'text', edit: { required: true, maxLength: 60, help: L.helpStoreName } },
    { key: 'contactEmail', label: L.fieldContactEmail, kind: 'email', edit: { required: true, maxLength: 120 } },
    { key: 'supportPhone', label: L.fieldSupportPhone, kind: 'phone', edit: { maxLength: 30 } },
    { key: 'currency', label: L.fieldCurrency, kind: 'status', options: [option('EUR', 'EUR'), option('GBP', 'GBP'), option('USD', 'USD')], edit: { required: true } },
    { key: 'language', label: L.fieldLanguage, kind: 'status', options: [option('en', L.languageEnglish), option('de', L.languageGerman)], edit: { required: true } },
  ];
  const orders: readonly Field[] = [
    { key: 'freeShippingFrom', label: L.fieldFreeShipping, kind: 'money', edit: { required: true, min: 0, help: L.helpFreeShipping } },
    { key: 'holdUnpaidDays', label: L.fieldHoldUnpaid, kind: 'number', unit: L.unitDays, edit: { required: true, min: 1, max: 60, help: L.helpHoldUnpaid } },
    { key: 'allowBackorders', label: L.fieldBackorders, kind: 'boolean', edit: { help: L.helpBackorders } },
  ];
  const notifications: readonly Field[] = [
    { key: 'notifyNewOrder', label: L.fieldNotifyOrder, kind: 'boolean', edit: {} },
    { key: 'notifyLowStock', label: L.fieldNotifyLow, kind: 'boolean', edit: {} },
    { key: 'digest', label: L.fieldDigest, kind: 'status', options: [option('daily', L.digestDaily), option('weekly', L.digestWeekly), option('off', L.digestOff)], edit: { required: true } },
    { key: 'notifyEmail', label: L.fieldNotifyEmail, kind: 'email', edit: { maxLength: 120, help: L.helpNotifyEmail } },
  ];
  const all: readonly Field[] = [...general, ...orders, ...notifications];

  /** The row without its id: what the form shows. */
  async function current(): Promise<Record<string, Value>> {
    const row = await source.get(SETTINGS_ID);
    const values: Record<string, Value> = {};
    for (const [key, value] of Object.entries(row ?? {})) if (key !== 'id') values[key] = value;
    return values;
  }

  const save: Action = {
    id: 'save', label: L.actionSave, icon: 'check', tone: 'primary', on: 'module', access: 'settings.edit', needs: ['update'], input: all,
    async run(ctx): Promise<ActionResult> {
      const row = await source.get(SETTINGS_ID);
      const before = await current();
      // Only what the form sent, and only where it differs: an absent value is never written.
      const patch: Record<string, Value> = {};
      const changed: string[] = [];
      for (const field of all) {
        const sent = ctx.input[field.key];
        if (sent === undefined) continue;
        const next = typeof sent === 'string' ? sent.trim() : sent;
        if (JSON.stringify(next) === JSON.stringify(before[field.key])) continue;
        patch[field.key] = next;
        changed.push(field.label);
      }
      if (changed.length === 0) return { ok: false, message: L.errorNothingChanged };
      const after = { ...before, ...patch };
      const email = (key: string): string => (typeof after[key] === 'string' ? String(after[key]) : '');
      if ('contactEmail' in patch && !EMAIL.test(email('contactEmail'))) return { ok: false, message: L.errorEmail, fields: { contactEmail: L.errorEmail } };
      if ('notifyEmail' in patch && email('notifyEmail') !== '' && !EMAIL.test(email('notifyEmail'))) return { ok: false, message: L.errorEmail, fields: { notifyEmail: L.errorEmail } };
      const wantsMessages = after.notifyNewOrder === true || after.notifyLowStock === true || after.digest !== 'off';
      if (wantsMessages && email('notifyEmail') === '') return { ok: false, message: L.errorNotifyEmail, fields: { notifyEmail: L.errorNotifyEmail } };
      await source.update!(SETTINGS_ID, patch, row ?? undefined);
      return { ok: true, summary: L.summarySaved(changed.join(', ')) };
    },
  };

  return defineModule({
    id: 'settings',
    title: L.title,
    icon: 'settings',
    group: L.group,
    text: L.text,
    access: {
      read: 'settings.read',
      permissions: [
        { id: 'settings.read', label: L.permRead },
        { id: 'settings.edit', label: L.permEdit },
      ],
    },
    // The row has no pages of its own and is never searched: the resource says where the module reads and writes.
    resource: { one: L.resourceOne, many: L.resourceMany, fields: all, titleKey: 'storeName', searchKeys: [], source },
    pages: [
      {
        view: 'form', path: '', title: L.pageTitle, text: L.pageText, saveAction: 'save', load: current,
        sections: [
          { title: L.sectionGeneral, text: L.sectionGeneralText, fields: general },
          { title: L.sectionOrders, text: L.sectionOrdersText, fields: orders },
          { title: L.sectionNotifications, text: L.sectionNotificationsText, fields: notifications },
        ],
      },
    ],
    actions: [save],
  });
}
