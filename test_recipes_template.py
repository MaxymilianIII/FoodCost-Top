#!/usr/bin/env python3
"""
Focused test for recipes template download endpoint
"""
import requests
import tempfile
import os
import pandas as pd

def test_recipes_template_download():
    """Test the recipes template download endpoint as specified in the review request"""
    
    base_url = "https://recipe-bulk-fix.preview.emergentagent.com"
    api_url = f"{base_url}/api"
    
    print("🧪 Testing Recipes Template Download Endpoint")
    print("=" * 60)
    
    # Step 1: Login with test user
    print("\n1. 🔐 Logging in with test user (test@example.com / test123)...")
    login_data = {
        "email": "test@example.com",
        "password": "test123"
    }
    
    login_response = requests.post(f"{api_url}/auth/login", json=login_data)
    
    if login_response.status_code != 200:
        print(f"❌ Login failed: {login_response.status_code}")
        try:
            print(f"   Response: {login_response.json()}")
        except:
            print(f"   Response: {login_response.text}")
        return False
    
    login_result = login_response.json()
    token = login_result.get('token')
    user_info = login_result.get('user', {})
    
    print(f"✅ Login successful")
    print(f"   User: {user_info.get('email')} ({user_info.get('name')})")
    print(f"   Token: {token[:20]}..." if token else "   No token received")
    
    if not token:
        print("❌ No authentication token received")
        return False
    
    # Step 2: Test without authentication (should return 401)
    print("\n2. 🚫 Testing without authentication (should return 401)...")
    unauth_response = requests.get(f"{api_url}/recipes/template")
    
    if unauth_response.status_code == 401:
        print("✅ Unauthenticated request correctly returned 401")
    else:
        print(f"❌ Expected 401, got {unauth_response.status_code}")
        return False
    
    # Step 3: Test with authentication
    print("\n3. 📥 Testing template download with authentication...")
    headers = {'Authorization': f'Bearer {token}'}
    
    auth_response = requests.get(f"{api_url}/recipes/template", headers=headers)
    
    # Verify status code
    if auth_response.status_code != 200:
        print(f"❌ Expected 200, got {auth_response.status_code}")
        try:
            print(f"   Response: {auth_response.json()}")
        except:
            print(f"   Response: {auth_response.text}")
        return False
    
    print("✅ Status code: 200")
    
    # Step 4: Verify Content-Type
    content_type = auth_response.headers.get('Content-Type', '')
    expected_content_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    
    if content_type != expected_content_type:
        print(f"❌ Content-Type mismatch")
        print(f"   Expected: {expected_content_type}")
        print(f"   Got: {content_type}")
        return False
    
    print(f"✅ Content-Type: {content_type}")
    
    # Step 5: Verify Content-Disposition
    content_disposition = auth_response.headers.get('Content-Disposition', '')
    expected_disposition = 'attachment; filename=template_ricette.xlsx'
    
    if content_disposition != expected_disposition:
        print(f"❌ Content-Disposition mismatch")
        print(f"   Expected: {expected_disposition}")
        print(f"   Got: {content_disposition}")
        return False
    
    print(f"✅ Content-Disposition: {content_disposition}")
    
    # Step 6: Verify file size
    file_size = len(auth_response.content)
    
    if file_size <= 5000:
        print(f"❌ File too small: {file_size} bytes (expected > 5000)")
        return False
    
    print(f"✅ File size: {file_size} bytes (> 5000 ✓)")
    
    # Step 7: Verify it's a valid Excel file
    print("\n4. 📊 Validating Excel file content...")
    
    try:
        # Save to temporary file
        with tempfile.NamedTemporaryFile(suffix='.xlsx', delete=False) as tmp_file:
            tmp_file.write(auth_response.content)
            tmp_file_path = tmp_file.name
        
        # Try to read with pandas
        df = pd.read_excel(tmp_file_path)
        
        # Clean up
        os.unlink(tmp_file_path)
        
        print(f"✅ Excel file is valid")
        print(f"   Rows: {len(df)}")
        print(f"   Columns: {list(df.columns)}")
        
        # Check for expected columns
        expected_columns = ['nome', 'categoria', 'descrizione', 'porzioni']
        missing_columns = [col for col in expected_columns if col not in df.columns.str.lower()]
        
        if missing_columns:
            print(f"❌ Missing expected columns: {missing_columns}")
            return False
        
        print(f"✅ All expected columns present: {expected_columns}")
        
        # Show sample data
        if len(df) > 0:
            print(f"\n📋 Sample data:")
            for i, row in df.head(2).iterrows():
                print(f"   Row {i+1}: {row['nome']} ({row['categoria']}) - {row['porzioni']} porzioni")
        
    except Exception as e:
        print(f"❌ Excel validation failed: {str(e)}")
        return False
    
    print("\n" + "=" * 60)
    print("🎉 ALL TESTS PASSED!")
    print("✅ Authentication required (401 without token)")
    print("✅ Correct status code (200)")
    print("✅ Correct Content-Type")
    print("✅ Correct Content-Disposition header")
    print("✅ File size > 5000 bytes")
    print("✅ Valid Excel file with expected structure")
    
    return True

if __name__ == "__main__":
    success = test_recipes_template_download()
    exit(0 if success else 1)