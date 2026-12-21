#!/usr/bin/env bash
# Run inside the generated deployment kit with an authorised AWS CLI session.
set -euo pipefail
cd "$(dirname "$0")"
export AWS_DEFAULT_REGION="${BOLLYPOP_REGION:-ap-south-1}"
export AWS_REGION="$AWS_DEFAULT_REGION" AWS_PAGER=""
stack="${BOLLYPOP_STACK:-bollypop-live}"
test -f lambda/server/lambda.mjs && test -f public/index.html && test -f portable.template || {
  echo 'Run inside the unpacked BollyPop AWS kit.' >&2
  exit 1
}
account=$(aws sts get-caller-identity --query Account --output text)
echo "Deploying $stack in $AWS_REGION to $account. AWS usage charges apply."
# Keep deployment objects private and separate from the site's assets.
artifacts="bollypop-deploy-${account}-${AWS_REGION}"
if ! aws s3api head-bucket --bucket "$artifacts" --expected-bucket-owner "$account" 2>/dev/null; then
  aws s3 mb "s3://$artifacts"
fi
aws s3api head-bucket --bucket "$artifacts" --expected-bucket-owner "$account"
aws cloudformation package --template-file template.yaml --s3-bucket "$artifacts" \
  --s3-prefix "$stack" --output-template-file packaged.yaml
aws cloudformation deploy --template-file packaged.yaml --stack-name "$stack" \
  --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset
stack_output() {
  aws cloudformation describe-stacks --stack-name "$stack" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue | [0]" --output text
}
assets=$(stack_output AssetBucketName)
distribution=$(stack_output DistributionId)
site=$(stack_output SiteUrl)
aws s3api head-bucket --bucket "$assets" --expected-bucket-owner "$account"
cache='public,max-age=0,s-maxage=300,must-revalidate'
aws s3 cp public/ "s3://$assets/" --recursive --only-show-errors --cache-control "$cache" \
  --exclude 'index.html' --exclude 'sw.js' --exclude '*.mjs' --exclude '*.webmanifest'
aws s3 cp public/ "s3://$assets/" --recursive --only-show-errors --cache-control "$cache" \
  --exclude '*' --include '*.mjs' --content-type 'text/javascript; charset=utf-8'
aws s3 cp public/manifest.webmanifest "s3://$assets/manifest.webmanifest" --cache-control "$cache" \
  --content-type 'application/manifest+json; charset=utf-8'
aws s3 cp public/index.html "s3://$assets/index.html" --cache-control no-cache --content-type 'text/html; charset=utf-8'
aws s3 cp public/sw.js "s3://$assets/sw.js" --cache-control no-cache --content-type 'text/javascript; charset=utf-8'
invalidation=$(aws cloudfront create-invalidation --distribution-id "$distribution" --paths '/*' --query Invalidation.Id --output text)
aws cloudfront wait invalidation-completed --distribution-id "$distribution" --id "$invalidation"
python3 verify.py "$site"
