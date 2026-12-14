'use client';

import { Fragment } from 'react';

import type { Role } from '../admin-types';
import type { ScreenOf } from '../frame';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Empty } from '../ui/primitives';

/** The same rule the conductor decides by: `*` grants everything, `orders.*` a whole module, else the exact id. */
const grants = (role: Role, permission: string): boolean =>
  role.grants.some((grant) => grant === '*' || grant === permission || (grant.endsWith('.*') && permission.startsWith(grant.slice(0, -1))));

/** Who may do what: roles side by side, the permissions of each module under its name. To look at, not to change. */
export function MatrixScreen({ screen }: { screen: ScreenOf<'matrix'> }) {
  const { frame, labels } = useAdmin();
  const { roles } = screen;
  const modules = screen.modules.filter((module) => module.permissions.length > 0);
  if (roles.length === 0 || modules.length === 0) return <div className="border-t"><Empty title={labels.matrixEmptyTitle} text={labels.matrixEmptyText} /></div>;

  // Both the heads of the columns and the names of the rows stay in sight, so the box scrolls by itself.
  const side = 'sticky left-0 z-10 w-[46vw] min-w-[168px] max-w-[320px] border-r px-4 text-left sm:w-auto sm:min-w-[280px] sm:px-6';
  return (
    // `relative`: the words for screen readers in the cells hang on this box and not on the page, which would then scroll.
    <div tabIndex={0} role="region" aria-label={labels.matrixTable} className="adm-scroll relative max-h-[calc(100dvh-var(--adm-top)-var(--adm-bottom,0px))] border-y focus-visible:-outline-offset-2">
      <table className="w-full min-w-max border-separate border-spacing-0">
        <caption className="adm-sr">{labels.matrixTable}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${side} top-0 z-20! h-11 border-b bg-adm-surface align-middle`}>
              <span className="adm-label">{labels.matrixPermission}</span>
            </th>
            {roles.map((role) => {
              const note = [role.id === frame.user.role ? labels.matrixYours : '', role.grants.includes('*') ? labels.matrixAll : ''].filter(Boolean).join(', ');
              return (
                <th key={role.id} scope="col" className="sticky top-0 z-10 h-11 min-w-[104px] border-b bg-adm-surface px-4 text-center align-middle">
                  <span className="block font-semibold whitespace-nowrap text-adm-ink">{role.label}</span>
                  {note ? <span className="block text-[11px] leading-4 font-normal whitespace-nowrap text-adm-muted">{note}</span> : null}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {modules.map((module) => (
            <Fragment key={module.id}>
              <tr>
                <th scope="rowgroup" className={`${side} h-9 border-r-0! border-b bg-adm-alt align-middle`}>
                  <span className="flex items-center gap-2 font-semibold text-adm-ink">
                    <Icon name={module.icon} size={14} className="text-adm-muted" />
                    <span className="truncate">{module.title}</span>
                  </span>
                </th>
                <td colSpan={roles.length} className="border-b bg-adm-alt" />
              </tr>
              {module.permissions.map((permission) => (
                <tr key={permission.id} className="group/row">
                  <th scope="row" className={`${side} h-(--adm-row) border-b bg-adm-surface py-1 align-middle font-normal group-hover/row:bg-adm-alt`}>
                    <span className="block text-adm-ink sm:inline">{permission.label}</span>
                    <span className="block truncate font-mono text-[11px] leading-4 text-adm-muted sm:ml-2 sm:inline">{permission.id}</span>
                  </th>
                  {roles.map((role) => {
                    const may = grants(role, permission.id);
                    return (
                      <td key={role.id} className="border-b px-4 text-center align-middle group-hover/row:bg-adm-alt">
                        <span className="adm-sr">{may ? labels.matrixYes : labels.matrixNo}</span>
                        <Icon name={may ? 'check' : 'minus'} size={may ? 16 : 12} className={`mx-auto ${may ? 'text-adm-ink' : 'text-adm-muted'}`} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
