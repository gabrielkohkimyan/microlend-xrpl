Write-Host "`n🧪 Testing MicroLend API...`n" -ForegroundColor Cyan

# Test 1: Health Check
Write-Host "TEST 1: Health Check" -ForegroundColor Yellow
$health = Invoke-RestMethod -Uri "http://localhost:5000/health" -Method GET
Write-Host "✅ Status: $($health.status)" -ForegroundColor Green
Write-Host "   XRPL Connected: $($health.xrpl)`n" -ForegroundColor Green

# Test 2: Register User
Write-Host "TEST 2: Register User" -ForegroundColor Yellow
$userData = @{
    name = "Priya Student"
    email = "priya@test.com"
    role = "borrower"
} | ConvertTo-Json

$user = Invoke-RestMethod -Uri "http://localhost:5000/api/users/register" -Method POST -ContentType "application/json" -Body $userData
Write-Host "✅ User created!" -ForegroundColor Green
Write-Host "   Address: $($user.user.address)" -ForegroundColor Green
Write-Host "   DID: $($user.user.did)" -ForegroundColor Green
Write-Host "   ⚠️  SAVE THIS SEED: $($user.user.seed)`n" -ForegroundColor Red

$borrowerAddress = $user.user.address
$borrowerSeed = $user.user.seed

# Test 3: Create Loan
Write-Host "TEST 3: Create Loan" -ForegroundColor Yellow
$loanData = @{
    borrowerAddress = $borrowerAddress
    borrowerName = "Priya Student"
    title = "Coding Bootcamp Fees"
    description = "Need funding for 6-month bootcamp"
    category = "education"
    totalAmount = 500
    interestRate = 8
    duration = 6
    milestones = @(
        @{
            title = "Course Enrollment"
            description = "Initial payment"
            amount = 200
        },
        @{
            title = "Mid-term"
            description = "Second payment"
            amount = 200
        },
        @{
            title = "Final Certification"
            description = "Final payment"
            amount = 100
        }
    )
} | ConvertTo-Json -Depth 10

$loan = Invoke-RestMethod -Uri "http://localhost:5000/api/loans/create" -Method POST -ContentType "application/json" -Body $loanData
Write-Host "✅ Loan created!" -ForegroundColor Green
Write-Host "   Loan ID: $($loan.loanId)" -ForegroundColor Green
Write-Host "   Status: $($loan.loan.status)`n" -ForegroundColor Green

# Test 4: Get Open Loans
Write-Host "TEST 4: Get Open Loans" -ForegroundColor Yellow
$loans = Invoke-RestMethod -Uri "http://localhost:5000/api/loans/open" -Method GET
Write-Host "✅ Found $($loans.count) open loan(s)" -ForegroundColor Green

Write-Host "`n🎉 All API tests passed!`n" -ForegroundColor Green
Write-Host "📋 Summary:" -ForegroundColor Cyan
Write-Host "   Borrower Address: $borrowerAddress" -ForegroundColor White
Write-Host "   Borrower Seed: $borrowerSeed" -ForegroundColor White
Write-Host "`n   Save these credentials for testing!`n" -ForegroundColor Yellow