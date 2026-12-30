import { Link } from 'react-router';
import { ArrowUpRight, CalendarDays, FileText, ListChecks, Plus } from 'lucide-react';
import type { editorialDesk } from './editorial-desk.server';
import { useStaffDate } from './display-timezone';
import { PageHeading } from './ui';

type Report = Awaited<ReturnType<typeof editorialDesk>>;
const labels = {
  review: 'In review',
  scheduled: 'Scheduled',
  draft: 'Drafts',
  published: 'Published',
  archived: 'Archived',
};
export function PublishingDesk({ report }: { report: Report }) {
  const display = useStaffDate();
  const stamp = Date.parse(report.asOf);
  return (
    <>
      <PageHeading
        eyebrow={report.publisher ? 'PUBLISHER' : 'EDITOR'}
        title="Publishing desk"
        description={
          report.publisher
            ? 'Review submissions and check the next publication dates.'
            : 'Continue a draft or see what is waiting for approval.'
        }
      >
        <Link className="crm-button secondary" to="/admin/media">
          Media library
        </Link>
        <Link className="crm-button" to="/admin/blogs/new">
          <Plus size={17} />
          New article
        </Link>
      </PageHeading>
      <section className="crm-panel studio-desk">
        <div className="studio-desk-top">
          <div>
            <h2>
              {report.total ?? '—'} {report.total === 1 ? 'article' : 'articles'}
            </h2>
            <small>Updated {display(report.asOf)}</small>
          </div>
          <Link className="crm-button secondary" to="/admin/blogs">
            Open blog studio
          </Link>
        </div>
        <div className="studio-counts" aria-label="All articles by status">
          {report.groups.map(({ status, count }) => {
            const value = (
              <>
                <strong>{count ?? '—'}</strong>
                <span>{labels[status]}</span>
              </>
            );
            return report.filters ? (
              <Link
                to={'/admin/blogs?status=' + status}
                aria-label={(count ?? 'Unavailable') + ' ' + labels[status]}
                key={status}
              >
                {value}
              </Link>
            ) : (
              <div key={status}>{value}</div>
            );
          })}
        </div>
      </section>
      {report.partial && (
        <p role="status" className="crm-alert">
          Some counts could not be confirmed. Open the library for the latest records.
        </p>
      )}
      <div className="studio-queues">
        {report.groups
          .filter((g) => ['review', 'scheduled', 'draft'].includes(g.status))
          .map((group) => {
            const scheduled = group.status === 'scheduled';
            const Icon = scheduled ? CalendarDays : group.status === 'review' ? ListChecks : FileText;
            const context = report.filters ? '?' + new URLSearchParams({ library: 'status=' + group.status }) : '';
            return (
              <section key={group.status} className="crm-panel" aria-label={labels[group.status]}>
                <div className="studio-queue-title">
                  <Icon size={20} />
                  <h2>{labels[group.status]}</h2>
                </div>
                {group.items.map((item) => {
                  const date = Date.parse(item.date),
                    valid = Number.isFinite(date);
                  return (
                    <Link to={'/admin/blogs/' + item.id + '/edit' + context} key={item.id}>
                      <strong>{item.title}</strong>
                      <span>
                        {item.author || 'Author unspecified'} · {item.section} · v{item.version}
                      </span>
                      <small className={scheduled && (!valid || date <= stamp) ? 'studio-late' : undefined}>
                        {!valid
                          ? 'Check date'
                          : !scheduled
                            ? 'Edited ' + display(item.date)
                            : date <= stamp
                              ? 'Check overdue schedule · ' + display(item.date)
                              : 'Scheduled ' + display(item.date)}
                      </small>
                    </Link>
                  );
                })}
                {!group.items.length && (
                  <p className="crm-muted">{group.count === null ? 'Queue unavailable.' : 'No articles here.'}</p>
                )}
                {report.filters && !!group.count && (
                  <Link className="studio-history-link" to={'/admin/blogs?status=' + group.status}>
                    View {labels[group.status].toLowerCase()} <ArrowUpRight size={16} />
                  </Link>
                )}
              </section>
            );
          })}
      </div>
    </>
  );
}
