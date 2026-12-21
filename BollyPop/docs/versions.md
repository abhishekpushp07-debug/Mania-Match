# Local tools · 2026-12-21 UTC

The web server and score replay use Node 24 LTS. AWS CLI runs in an isolated Python environment without a login.

```text
$ node -v
v24.22.3
$ node -p process.release.lts
Krypton
$ npm --version
11.19.1
$ git --version
git version 2.56.1
$ aws --version
aws-cli/1.46.3 Python/3.12.14 Linux/6.18.64 botocore/1.43.62
```
