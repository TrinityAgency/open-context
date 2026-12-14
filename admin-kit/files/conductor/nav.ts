import type { Command, Frame, NavGroup, NavItem } from '../frame';
import { specOf, type House, type Installed, type Visit } from './house';

async function badgeOf(visit: Visit, { module }: Installed): Promise<NavItem['badge']> {
  try {
    const badge = await module.badge?.(visit.ctx);
    return badge ? { value: badge.value, label: badge.label, tone: badge.tone ?? 'neutral' } : undefined;
  } catch (error) {
    console.error(`[admin] ${module.id}: the badge could not be loaded`, error);
    return undefined;
  }
}

async function itemOf(visit: Visit, installed: Installed): Promise<NavItem> {
  const { module, href, routes } = installed;
  const badge = await badgeOf(visit, installed);
  const children = routes
    .filter(({ page, fixed }) => fixed && page.path !== '' && visit.opens(page))
    .map(({ page }) => ({ title: page.title, href: `${href}${page.path}` }));
  return { id: module.id, title: module.title, icon: module.icon, href, ...(badge && { badge }), ...(children.length > 0 && { children }) };
}

function commandsOf(house: House, visit: Visit): Command[] {
  return visit.modules.flatMap(({ module, href, routes, steps }) => [
    ...routes.filter(({ page, fixed }) => fixed && visit.opens(page)).map(({ page }): Command => ({
      id: `${module.id}${page.path}`,
      title: page.path === '' ? module.title : page.title,
      group: house.labels.goTo,
      icon: module.icon,
      words: [module.title, page.title, page.text].filter(Boolean).join(' '),
      href: `${href}${page.path}`,
    })),
    ...[...steps.values()].filter(({ action, form }) => action.on === 'module' && !form && visit.can(action.access)).map((step): Command => ({
      id: `${module.id}:${step.action.id}`,
      title: step.action.label,
      group: module.title,
      icon: step.action.icon ?? module.icon,
      words: module.title,
      run: { module: module.id, action: specOf(step) },
    })),
  ]);
}

/** The shell around every page, as this user may see it. */
export async function frameFor(house: House, visit: Visit): Promise<Frame> {
  const { title, base, locale, currency, timeZone, labels, roles } = house;
  const { id, name, email, role } = visit.user;
  const home: NavItem = { id: 'overview', title: labels.overview, icon: 'home', href: base || '/' };

  // Groups stand where their first module stands. Modules without a group join the overview at the top.
  const groups = new Map<string | null, NavGroup>([[null, { title: null, items: [home] }]]);
  const items = await Promise.all(visit.modules.map((installed) => itemOf(visit, installed)));
  visit.modules.forEach(({ module }, i) => {
    const key = module.group ?? null;
    const group = groups.get(key) ?? { title: key, items: [] };
    group.items.push(items[i]!);
    groups.set(key, group);
  });

  return {
    title, base, locale, currency, timeZone,
    now: visit.ctx.now,
    user: { id, name, email, role, roleLabel: roles.find((one) => one.id === role)?.label ?? labels.noRole },
    nav: [...groups.values()],
    commands: [{ id: 'overview', title: labels.overview, group: labels.goTo, icon: 'home', href: base || '/' }, ...commandsOf(house, visit)],
  };
}
