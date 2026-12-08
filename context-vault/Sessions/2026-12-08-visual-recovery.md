# Native visual article recovery

CMS-VISUAL-RECOVERY-01 extends the existing private article recovery service to render pending visual text/formatting changes against the unchanged article. Recovery revisions and the previously saved change set prevent overwriting a different recovered body. Existing metadata and protected markup remain intact. The native editor debounces saves and halts on an unreviewed draft or unconfirmed save. The existing recovery review opens the recovered HTML in the source editor; it does not automatically restore the visual form or publish the article.

The capability is default-off and requires the existing private recovery and visual editor flags. Unsaved structural-operation forms, offline editing and native-device verification are not covered. No infrastructure, production data, deployment or OTA was changed.

Continuation: new visual recovery drafts retain their validated change list alongside HTML, so a reviewed draft can be reopened in the block editor. The server checks the draft revision, article version and that applying those changes reproduces the saved HTML. Clients that omit stored visual data cannot silently replace it. Older HTML-only drafts remain available through the source editor. Incomplete structural-operation forms remain unimplemented.
