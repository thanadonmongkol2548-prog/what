#!/usr/bin/env bash
# ขึ้น Cloud Run จาก Google Cloud Shell:  bash deploy.sh PROJECT_ID
set -euo pipefail
cd "$(dirname "$0")"
PROJECT="${1:-}"
REGION="${REGION:-asia-southeast1}"
SERVICE="${SERVICE:-farm-planner}"
if [ -z "$PROJECT" ]; then
  echo "ใส่ Project ID ด้วย เช่น  bash deploy.sh my-project-123"
  echo "โปรเจกต์ที่คุณมี:"
  gcloud projects list --format='value(projectId,name)'
  exit 1
fi
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --project "$PROJECT"
# โปรเจกต์ใหม่ต้องให้สิทธิ์ build (Cloud Run Builder) กับบัญชีบริการเริ่มต้นก่อน
NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member "serviceAccount:$NUMBER-compute@developer.gserviceaccount.com" \
  --role roles/run.builder --condition=None --quiet >/dev/null
# สิทธิ์ใหม่ใช้เวลากว่าจะมีผล จึงลองซ้ำได้
deploy() {
  gcloud run deploy "$SERVICE" --source . --project "$PROJECT" --region "$REGION" \
  --allow-unauthenticated --port 8080 --cpu 1 --memory 256Mi \
  --min-instances 0 --max-instances 2 --quiet
}
deploy || { echo "ยังไม่สำเร็จ รอสิทธิ์มีผล 2 นาทีแล้วลองอีกครั้ง"; sleep 120; deploy; }
URL="https://$SERVICE-$NUMBER.$REGION.run.app"
echo
echo "เสร็จแล้ว: $URL/"
echo "ใส่ลิงก์นี้ใน Site URL และ Redirect URLs ของ Supabase"
