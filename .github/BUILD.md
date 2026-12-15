# Push-triggered builds

Put one marker in the pushed head commit's message (subject or body).
Release markers can be on their own line or at the end of a subject, such as
`Fix iOS release build:release/ios`. Test markers must be on their own line.
Ordinary pushes to `main` skip builds. Manual workflow dispatch and `v*` release tags still work.

| Marker | Runs |
| --- | --- |
| `build:release` | All release platforms |
| `build:release/ios` | iOS upload to TestFlight |
| `build:release/android` | Android upload to Google Play internal testing |
| `build:release/mobile` | Both mobile releases |
| `build:release/desktop` | Desktop installers and a draft GitHub release |
| `build:test` or `build:test/all` | Frontend checks/builds and native desktop builds/checks |
| `build:test/run` | Frontend checks/builds and native desktop builds/checks |
| `build:test/check` | Lint and typecheck, including the kernel build needed for its exports |

Release markers use `.github/release-version`. Update that file for a new version,
or override it in the marker: `build:release/ios 0.2.25`.
The workflow run number supplies the increasing store build number.
Only the head commit's markers count when pushing several commits together.
No marker creates an empty commit or pushes anything automatically.
