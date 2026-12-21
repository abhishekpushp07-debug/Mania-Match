# BollyPop on AWS

This kit creates a public HTTPS game with a shared lobby. The default stack is
`bollypop-live` in Mumbai (`ap-south-1`). Use an AWS account authorised for the
deployment. CloudFront, S3, API Gateway, Lambda, DynamoDB and logs can generate
charges. Set a budget alert before sharing the game. Use a private test group
for the first release. Anyone with the URL can play.

1. Open [AWS CloudShell](https://console.aws.amazon.com/cloudshell/home?region=ap-south-1).
   Under **Actions → Upload file**, upload the AWS ZIP.
2. Run the following command in CloudShell using the filename you uploaded.

   ```bash
   unzip -o BollyPop-v12-AWS.zip && bash BollyPop-AWS/deploy.sh
   ```

3. Wait for the game, health, lobby and cookie checks. Share the printed HTTPS
   link with your friend. The game opens directly in Friends. Enter one code
   and tap **Add**, then **Challenge**. The other player taps **Play**.
   The optional file `BollyPop-AWS/BollyPop-connected.html` includes that
   server address. Download it through **Actions → Download file** using the
   printed path. It opens the browser lobby from a solo copy.

Keep the same account, stack name and region for updates to retain the URL and
friend profiles. Upload and run the newer kit in the same way. The optional
environment variables `BOLLYPOP_REGION` and `BOLLYPOP_STACK` choose another
deployment. For a connected phone build, set `BOLLYPOP_LIVE_ORIGIN` to the
HTTPS origin printed by the deployment, omitting the slash and #friends,
before running the native build scripts. No player needs to configure an address.

Only the public folder is uploaded to the game bucket. The separate deployment
bucket holds private Lambda code. The account needs permissions to manage these
services, IAM service roles and CloudFormation stacks. The function reads its
tables using its own IAM role. No long-term credentials go into the ZIP.

Deleting the stack in CloudFormation takes the game offline. It retains the
data tables, private assets and deployment bucket. Review retention, backups,
logs and remaining costs before removing those separately. For production,
review privacy, account deletion, moderation, alarms, throttles and quotas.
The test lobby allows up to 100 friends and 1,000 blocks per player. Its
waiting index, polling costs and traffic limits need load testing before a
large public release.
