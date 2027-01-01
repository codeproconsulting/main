# Frozen CRM verification

Hermes, replace the damaged block with this one. Run only the read-only remeasurement under the approved non-root identity with trusted Node 24. Set TOOL to the absolute directory of the previously signed kit from 425f4c92 and CANDIDATE to the absolute frozen directory containing app and build. No rebuild, checkout, deployment, backup work, maintenance, lock change or import. Keep Espo active.

```bash
(
set -eu
env -i PATH="$PATH" node --input-type=module -e '
import fs from "node:fs"
import {createHash} from "node:crypto"
import {join,isAbsolute} from "node:path"
import {pathToFileURL} from "node:url"
let step="identity"
const check=x=>{if(!x)throw Error()}
const hash=b=>createHash("sha256").update(b).digest("hex")
try {
  check(process.getuid()!==0)
  step="node-version"
  check(process.versions.node.split(".")[0]==="24")
  step="paths"
  check(process.argv.slice(1).every(isAbsolute))
  const [tool,dir]=process.argv.slice(1).map(p=>fs.realpathSync(p))
  const read=name=>{
    const p=join(tool,name)
    check(fs.realpathSync(p)===p)
    check(fs.lstatSync(p).isFile())
    return fs.readFileSync(p)
  }
  step="manifest"
  const m=read("deploy/patches/espo-reader-286c3663.sha256")
  check(hash(m)==="760fc536c7680c1c2c4f9833ffb35cda94d223f2e6b6a619aeec58729f7aefdd")
  step="tools"
  for(const line of m.toString().trim().split("\n")){
    const [digest,name]=line.split("  ")
    check(hash(read(name))===digest)
  }
  step="load"
  const v=await import(pathToFileURL(join(tool,"scripts/prepare-espo-candidate.mjs")).href)
  step="compiled-tree"
  v.measureArtifacts(dir)
  step="source-and-build"
  const record=v.measureBuild(dir,"286c36632482667c9e6022f6adf05ed7d3957288")
  step="comparison"
  const measured=hash(JSON.stringify(record)+"\n")
  check(measured==="e593d2cd7a9bd115b26d255407a861c771bc139fd05e062bfb3d67ecd726e2f2")
  console.log("PASS",record.files,"compiled files",measured)
} catch(error){
  console.error("HOLD",step,error.code??"check")
  process.exitCode=1
}
' "${TOOL:?}" "${CANDIDATE:?}"
)
```

The protected original record already matched. Report the fresh PASS or HOLD stage, current serving revision and CRM-only switch readiness. A PASS leaves the switch pending separate approval. Do not send logs, paths or secrets.

## Reading the result

Send the fenced section and its opening instructions together. The block deliberately contains no pipe characters. Use the signed helper from the original [pinned staging kit](https://github.com/codeproconsulting/main/tree/425f4c9211915136c550f4caac7bcb4ae888caa0) on an isolated, read-only view. No dependency installation, production credentials, separate mirror or build is required. The two shell variables are local path names. The isolated Node process receives only a trusted search path and two directory arguments.

The administrator previously checked the public key and signed manifest. This command rechecks the manifest and five files, imports the two measurement functions without running the application, checks the 767 source inputs, and compares the resulting one-line verification record, including its newline, with the independently protected original. The compiled-file digest and the full verification-record digest are different quantities. The helper excludes the dependency installation and generated route types. Preserve the original dependency tree and separately protect runtime configuration.

| Stage | Next action |
| --- | --- |
| identity or node-version | Use the approved unprivileged verifier with the trusted Node 24 executable on its path. |
| paths, manifest or tools | Check the two directory roots, read-only access and full signed kit. Preserve originals. |
| load | Check the helper and its relative delivery module are available in the isolated environment. |
| compiled-tree | Check for the complete build directory in the frozen root. A tar file or nested build subdirectory is unsuitable. |
| source-and-build | Check whether the original allowlisted source tree is present alongside the compiled outputs and the retained files are unmodified. |
| comparison | Preserve both records. Resolve the mismatch with the duty administrator before promotion. |
| PASS | The frozen reader matched. Check the serving identity and request a separate production decision. |

Fida owns Hostinger backups. Do not initiate a restore, inspect the provider account or ask Hermes to run another drill. The [current operator sequence](ESPO-VPS-HANDOFF.md) separates the frozen reader from later migration reports, Staff distribution and supervised import.
