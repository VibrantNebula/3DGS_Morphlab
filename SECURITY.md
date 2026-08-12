# Security Policy

## Supported Versions

Morph Lab is pre-1.0 software. Security fixes are applied to the default development branch and, when practical, the most recent tagged release. Older tags do not receive backported fixes unless maintainers announce otherwise.

| Version | Supported |
| --- | --- |
| Default branch | Yes |
| Most recent release | Best effort |
| Older releases | No |

## Reporting a Vulnerability

Do not open a public issue for a suspected vulnerability. Use GitHub's private vulnerability reporting form:

<https://github.com/VibrantNebula/3DGS_Morphlab/security/advisories/new>

If private vulnerability reporting is unavailable, contact the repository owner privately through the contact information on their GitHub profile. Do not put vulnerability details in a public request for contact.

Include:

- the affected version, tag, or commit;
- impact and realistic attack scenario;
- reproduction steps or a minimal proof of concept;
- affected browser, operating system, and deployment configuration;
- whether asset-hosting, CORS, environment values, or tokens are involved; and
- any suggested mitigation, if known.

Do not include secrets, private scene data, access tokens, or third-party personal data in the report. Use placeholders and wait for maintainers to arrange a safer exchange if sensitive evidence is necessary.

Maintainers will assess reports and coordinate disclosure on a best-effort basis. Please allow time for validation and a fix before public disclosure. If a report is not a security issue, it may be redirected to the public issue tracker after sensitive details are removed and with the reporter's agreement.

## Scope Notes

Security issues can include client-side injection, unsafe handling of untrusted catalogs or URLs, credential exposure, dependency vulnerabilities with a demonstrated impact, or deployment behavior that unintentionally exposes private data.

Missing third-party assets, ordinary CORS configuration errors, performance limits, and unsupported XR behavior are usually operational or compatibility issues rather than vulnerabilities. Report those through the bug template unless they create a concrete security impact.
