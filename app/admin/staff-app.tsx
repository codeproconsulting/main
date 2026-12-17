import { Download, Smartphone, RefreshCw, ShieldCheck } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { staffRelease } from "./staff-release.server";
import { PageHeading } from "./ui";

export async function loader({ request }: LoaderFunctionArgs) {
  await requireStaff(request, true);
  return { release: await staffRelease() };
}

export default function StaffApp() {
  const { release } = useLoaderData<typeof loader>();
  return (
    <>
      <PageHeading
        eyebrow="STAFF TOOLS"
        title="Staff for Android"
        description="Get the verified Staff installer and update your Android phone in place."
      />
      <div className="staff-install">
        <section className="crm-panel" aria-labelledby="staff-release-title">
          <div className="staff-install-head">
            <Smartphone size={28} aria-hidden />
            <div>
              <p>ProConsulting Staff</p>
              <h2 id="staff-release-title">
                {release ? `Android ${release.version}` : "No installer available"}
              </h2>
            </div>
          </div>
          <div className="staff-install-body">
            {release ? (
              <>
                <p>
                  Internal release · Build {release.code} · {(release.bytes / 1048576).toFixed(1)} MB
                </p>
                <p>
                  Open <strong>More → Account and updates</strong> on your phone. Download only if your
                  installed build is older, or this is a new phone.
                </p>
                <a
                  className="crm-button"
                  href={`/admin/staff-app/download?sha256=${release.sha256}`}
                  download
                >
                  <Download size={18} aria-hidden /> Download Android APK
                </a>
                <details>
                  <summary>Check the installer</summary>
                  <p>
                    Runtime {release.runtime} · {release.channel} channel
                  </p>
                  <p>SHA-256</p>
                  <code>{release.sha256}</code>
                </details>
              </>
            ) : (
              <>
                <p role="status">
                  Your administrator has not made a verified Android installer available here. You can keep
                  using the CRM in this browser.
                </p>
                <p>
                  Already using Staff? Leave it installed. Compatible updates work independently of this page.
                </p>
              </>
            )}
          </div>
        </section>
        <section className="crm-panel staff-install-body">
          <h2>
            <ShieldCheck size={22} aria-hidden /> Updating an existing phone
          </h2>
          <ol>
            <li>
              Save open forms and check <strong>Pending work</strong>. Connect to Wi-Fi and confirm
              outstanding changes.
            </li>
            <li>
              Open the downloaded file. Choose <strong>Update</strong> when Android recognises the installed
              app.
            </li>
            <li>Open Staff and check the version, sign-in and pending work before updating another phone.</li>
          </ol>
          <p className="staff-stop">
            If Android requests removal or reports a conflict, stop. Keep Staff and its data. Ask your
            administrator to verify the installer.
          </p>
          <h2>
            <RefreshCw size={19} aria-hidden /> Routine updates
          </h2>
          <p>
            Compatible improvements download when the app starts online and normally apply the next time it
            opens. A new Android package is needed for changes to the native app.
          </p>
        </section>
      </div>
    </>
  );
}
