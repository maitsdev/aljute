#!/bin/sh
# Creates the media bucket in the bundled S3 storage and makes it publicly readable. Idempotent.
set -e
s3() { aws --endpoint-url "$S3_ENDPOINT" "$@"; }
i=0
until s3 s3api list-buckets >/dev/null 2>&1; do
  i=$((i + 1)); [ "$i" -gt 30 ] && echo "storage did not come up" && exit 1; sleep 2
done
s3 s3api head-bucket --bucket "$S3_BUCKET" 2>/dev/null || s3 s3api create-bucket --bucket "$S3_BUCKET"
s3 s3api put-bucket-policy --bucket "$S3_BUCKET" --policy "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":\"*\",\"Action\":[\"s3:GetObject\"],\"Resource\":[\"arn:aws:s3:::$S3_BUCKET/*\"]}]}"
echo "bucket $S3_BUCKET ready"
