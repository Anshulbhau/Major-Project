<# PowerShell demo script to exercise backend endpoints.
Usage: .\demo.ps1 -ApiBase 'http://localhost:4000' -Token 'your_bearer_token'
#>
param(
  [string]$ApiBase = "http://localhost:4000",
  [string]$Token = ""
)

if (-not $Token) { Write-Host 'Provide a JWT token to authorize (for farmer/distributor/retailer users)' ; exit 1 }

Write-Host "Using API base: $ApiBase"

function ApiPost($path, $body) {
  $url = "$ApiBase$path"
  $headers = @{ Authorization = "Bearer $Token"; 'Content-Type' = 'application/json' }
  $json = $body | ConvertTo-Json -Depth 10
  $resp = Invoke-RestMethod -Uri $url -Method Post -Headers $headers -Body $json -ErrorAction Stop
  return $resp
}

function ApiGet($path) {
  $url = "$ApiBase$path"
  $headers = @{ Authorization = "Bearer $Token" }
  $resp = Invoke-RestMethod -Uri $url -Method Get -Headers $headers -ErrorAction Stop
  return $resp
}

try {
  # Create a product (farmer user)
  $payload = @{ name = 'Demo Tomatoes'; category = 'vegetable'; price = 12.5; unit = 'kg'; quantity = 100; quality_grade = 'A'; farm_location = 'Demo Farm'; harvest_date = [DateTime]::UtcNow.ToString('o') }
  Write-Host "Creating product..."
  $p = ApiPost('/api/products', $payload)
  Write-Host "Created product id: $($p.data.id)"

  # Get QR
  $qrResp = ApiGet("/api/products/$($p.data.id)/qr")
  Write-Host "QR value: $($qrResp.qr)"

  # Post a product event
  $ePayload = @{ product_id = $p.data.id; actor_id = $p.data.farmer_id; event_type = 'created'; event_role = 'farmer'; notes = 'Harvested and packed'; price = $p.data.price }
  $ev = ApiPost('/api/events', $ePayload)
  Write-Host "Event created: $($ev.data.id)"

  # Query product details
  $prod = ApiGet("/api/products/$($p.data.id)")
  Write-Host "Product found, events: $($prod.events.Count)"

  # Query chain (if configured)
  try { $chain = ApiGet("/api/products/$($p.data.id)/chain"); Write-Host "On-chain events: $($chain.events.Count)" } catch { Write-Warning "Chain query failed: $_" }

} catch {
  Write-Error $_.Exception.Message
}
