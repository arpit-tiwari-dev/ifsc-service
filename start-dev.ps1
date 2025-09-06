Write-Host "Starting IFSC Service in development mode..." -ForegroundColor Green
Write-Host ""
Write-Host "Make sure MongoDB and Redis are running:" -ForegroundColor Yellow
Write-Host "- MongoDB: mongod" -ForegroundColor Cyan
Write-Host "- Redis: redis-server" -ForegroundColor Cyan
Write-Host ""
Write-Host "Starting server..." -ForegroundColor Green
npm run dev
