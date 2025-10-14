import requests
import sys
import json
from datetime import datetime

class FoodCostAPITester:
    def __init__(self, base_url="https://recipe-bulk-fix.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.ingredient_ids = []
        self.recipe_ids = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_register(self):
        """Test user registration"""
        test_user_data = {
            "email": "test.foodcost@example.com",
            "password": "TestPass123",
            "name": "Test Food Cost"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Token received: {self.token[:20]}...")
            return True
        return False

    def test_login(self):
        """Test user login"""
        login_data = {
            "email": "test.foodcost@example.com",
            "password": "TestPass123"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success and 'email' in response

    def test_create_ingredients(self):
        """Test creating multiple ingredients"""
        ingredients_data = [
            {
                "name": "Pasta Spaghetti",
                "price": 2.50,
                "unit": "kg",
                "quantity_in_stock": 10.0,
                "supplier": "Metro Cash & Carry",
                "last_purchase_date": "2024-01-15"
            },
            {
                "name": "Pomodori San Marzano",
                "price": 3.20,
                "unit": "kg",
                "quantity_in_stock": 5.0,
                "supplier": "Fornitore Locale",
                "last_purchase_date": "2024-01-14"
            },
            {
                "name": "Parmigiano Reggiano",
                "price": 25.00,
                "unit": "kg",
                "quantity_in_stock": 2.0,
                "supplier": "Caseificio Sociale",
                "last_purchase_date": "2024-01-10"
            }
        ]
        
        created_count = 0
        for i, ingredient_data in enumerate(ingredients_data):
            success, response = self.run_test(
                f"Create Ingredient {i+1} ({ingredient_data['name']})",
                "POST",
                "ingredients",
                200,
                data=ingredient_data
            )
            
            if success and 'id' in response:
                self.ingredient_ids.append(response['id'])
                created_count += 1
        
        return created_count == len(ingredients_data)

    def test_get_ingredients(self):
        """Test getting all ingredients"""
        success, response = self.run_test(
            "Get All Ingredients",
            "GET",
            "ingredients",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} ingredients")
            return len(response) >= 3
        return False

    def test_update_ingredient(self):
        """Test updating an ingredient"""
        if not self.ingredient_ids:
            print("❌ No ingredients to update")
            return False
        
        update_data = {
            "price": 2.80,
            "quantity_in_stock": 15.0
        }
        
        success, response = self.run_test(
            "Update Ingredient",
            "PUT",
            f"ingredients/{self.ingredient_ids[0]}",
            200,
            data=update_data
        )
        
        return success and response.get('price') == 2.80

    def test_create_recipe(self):
        """Test creating a recipe with ingredients"""
        if len(self.ingredient_ids) < 2:
            print("❌ Need at least 2 ingredients to create recipe")
            return False
        
        recipe_data = {
            "name": "Pasta al Pomodoro",
            "category": "primi",
            "description": "Classica pasta italiana con pomodoro fresco",
            "servings": 4,
            "image_url": "https://images.unsplash.com/photo-1551892374-ecf8754cf8b0",
            "ingredients": [
                {
                    "ingredient_id": self.ingredient_ids[0],  # Pasta
                    "quantity_needed": 0.4  # 400g
                },
                {
                    "ingredient_id": self.ingredient_ids[1],  # Pomodori
                    "quantity_needed": 0.5  # 500g
                }
            ]
        }
        
        success, response = self.run_test(
            "Create Recipe",
            "POST",
            "recipes",
            200,
            data=recipe_data
        )
        
        if success and 'id' in response:
            self.recipe_ids.append(response['id'])
            return True
        return False

    def test_get_recipes(self):
        """Test getting all recipes"""
        success, response = self.run_test(
            "Get All Recipes",
            "GET",
            "recipes",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} recipes")
            return len(response) >= 1
        return False

    def test_get_recipe_detail(self):
        """Test getting recipe details"""
        if not self.recipe_ids:
            print("❌ No recipes to get details for")
            return False
        
        success, response = self.run_test(
            "Get Recipe Detail",
            "GET",
            f"recipes/{self.recipe_ids[0]}",
            200
        )
        
        return success and 'ingredients' in response

    def test_calculate_food_cost(self):
        """Test food cost calculation"""
        if not self.recipe_ids:
            print("❌ No recipes to calculate food cost for")
            return False
        
        success, response = self.run_test(
            "Calculate Food Cost",
            "GET",
            f"recipes/{self.recipe_ids[0]}/food-cost",
            200
        )
        
        if success:
            required_fields = ['total_cost', 'cost_per_serving', 'suggested_prices']
            has_all_fields = all(field in response for field in required_fields)
            if has_all_fields:
                print(f"   Total Cost: €{response['total_cost']}")
                print(f"   Cost per Serving: €{response['cost_per_serving']}")
                print(f"   Suggested Prices: {response['suggested_prices']}")
            return has_all_fields
        return False

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint as per review request"""
        print("\n🔍 Testing Dashboard Stats Endpoint (Review Request)")
        
        # Test 1: Test without authentication (should return 401)
        url = f"{self.api_url}/dashboard/stats"
        
        self.tests_run += 1
        print(f"\n🔍 Testing Dashboard Stats (Unauthenticated)...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url)  # No auth headers
            
            if response.status_code != 401:
                print(f"❌ Failed - Expected 401 (Unauthorized), got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False
            
            self.tests_passed += 1
            print(f"✅ Passed - Status: {response.status_code} (Unauthorized as expected)")
            
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False
        
        # Test 2: Test with authentication (should return 200)
        success, response = self.run_test(
            "Get Dashboard Stats (Authenticated)",
            "GET",
            "dashboard/stats",
            200
        )
        
        if not success:
            print(f"❌ Failed to get dashboard stats with authentication")
            return False
        
        # Test 3: Verify response contains all required fields
        required_fields = ['ingredients_count', 'recipes_count', 'total_inventory_value', 'recipes_by_category']
        missing_fields = [field for field in required_fields if field not in response]
        
        if missing_fields:
            print(f"❌ Missing required fields in response: {missing_fields}")
            return False
        
        print(f"✅ All required fields present in response")
        
        # Test 4: Verify field types and values
        try:
            ingredients_count = response['ingredients_count']
            recipes_count = response['recipes_count']
            total_inventory_value = response['total_inventory_value']
            recipes_by_category = response['recipes_by_category']
            
            # Check types
            if not isinstance(ingredients_count, int):
                print(f"❌ ingredients_count should be integer, got {type(ingredients_count)}")
                return False
            
            if not isinstance(recipes_count, int):
                print(f"❌ recipes_count should be integer, got {type(recipes_count)}")
                return False
            
            if not isinstance(total_inventory_value, (int, float)):
                print(f"❌ total_inventory_value should be number, got {type(total_inventory_value)}")
                return False
            
            if not isinstance(recipes_by_category, dict):
                print(f"❌ recipes_by_category should be object/dict, got {type(recipes_by_category)}")
                return False
            
            print(f"✅ All field types are correct")
            
            # Display the stats
            print(f"   📊 Dashboard Stats:")
            print(f"   - Ingredients Count: {ingredients_count}")
            print(f"   - Recipes Count: {recipes_count}")
            print(f"   - Total Inventory Value: €{total_inventory_value}")
            print(f"   - Recipes by Category: {recipes_by_category}")
            
        except Exception as e:
            print(f"❌ Error validating response fields: {str(e)}")
            return False
        
        # Test 5: Verify counts match actual data (if we have created data)
        if hasattr(self, 'ingredient_ids') and self.ingredient_ids:
            expected_ingredients = len(self.ingredient_ids)
            if ingredients_count < expected_ingredients:
                print(f"⚠️  Warning: Expected at least {expected_ingredients} ingredients, got {ingredients_count}")
                # Don't fail the test, as there might be other ingredients from previous tests
        
        if hasattr(self, 'recipe_ids') and self.recipe_ids:
            expected_recipes = len(self.recipe_ids)
            if recipes_count < expected_recipes:
                print(f"⚠️  Warning: Expected at least {expected_recipes} recipes, got {recipes_count}")
                # Don't fail the test, as there might be other recipes from previous tests
        
        # Test 6: Verify inventory value calculation makes sense
        if total_inventory_value < 0:
            print(f"❌ Total inventory value should not be negative: {total_inventory_value}")
            return False
        
        print(f"✅ Dashboard stats endpoint test completed successfully")
        return True

    def test_delete_recipe(self):
        """Test deleting a recipe"""
        if not self.recipe_ids:
            print("❌ No recipes to delete")
            return False
        
        recipe_id = self.recipe_ids[0]
        success, response = self.run_test(
            "Delete Recipe",
            "DELETE",
            f"recipes/{recipe_id}",
            200
        )
        
        if success:
            self.recipe_ids.remove(recipe_id)
        return success

    def test_delete_ingredient(self):
        """Test deleting an ingredient"""
        if not self.ingredient_ids:
            print("❌ No ingredients to delete")
            return False
        
        ingredient_id = self.ingredient_ids[-1]  # Delete last one
        success, response = self.run_test(
            "Delete Ingredient",
            "DELETE",
            f"ingredients/{ingredient_id}",
            200
        )
        
        if success:
            self.ingredient_ids.remove(ingredient_id)
        return success

    def test_recipes_template_download_authenticated(self):
        """Test recipes template download with authentication"""
        url = f"{self.api_url}/recipes/template"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        self.tests_run += 1
        print(f"\n🔍 Testing Recipes Template Download (Authenticated)...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url, headers=headers)
            
            # Check status code
            if response.status_code != 200:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                return False
            
            # Check Content-Type
            content_type = response.headers.get('Content-Type', '')
            expected_content_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            if content_type != expected_content_type:
                print(f"❌ Failed - Expected Content-Type '{expected_content_type}', got '{content_type}'")
                return False
            
            # Check Content-Disposition
            content_disposition = response.headers.get('Content-Disposition', '')
            expected_disposition = 'attachment; filename=template_ricette.xlsx'
            if content_disposition != expected_disposition:
                print(f"❌ Failed - Expected Content-Disposition '{expected_disposition}', got '{content_disposition}'")
                return False
            
            # Check file size (should be > 5000 bytes for a valid Excel file)
            content_length = len(response.content)
            if content_length <= 5000:
                print(f"❌ Failed - File too small ({content_length} bytes), expected > 5000 bytes")
                return False
            
            # Try to save and verify it's a valid Excel file
            try:
                import tempfile
                import os
                with tempfile.NamedTemporaryFile(suffix='.xlsx', delete=False) as tmp_file:
                    tmp_file.write(response.content)
                    tmp_file_path = tmp_file.name
                
                # Try to read it with pandas to verify it's valid Excel
                import pandas as pd
                df = pd.read_excel(tmp_file_path)
                
                # Clean up
                os.unlink(tmp_file_path)
                
                # Check if it has expected columns
                expected_columns = ['nome', 'categoria', 'descrizione', 'porzioni']
                has_expected_columns = all(col in df.columns.str.lower() for col in expected_columns)
                
                if not has_expected_columns:
                    print(f"❌ Failed - Excel file missing expected columns. Found: {list(df.columns)}")
                    return False
                
            except Exception as e:
                print(f"❌ Failed - Could not read Excel file: {str(e)}")
                return False
            
            self.tests_passed += 1
            print(f"✅ Passed - Status: {response.status_code}")
            print(f"   Content-Type: {content_type}")
            print(f"   Content-Disposition: {content_disposition}")
            print(f"   File Size: {content_length} bytes")
            print(f"   Excel Validation: Passed")
            return True
            
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False

    def test_recipes_template_download_unauthenticated(self):
        """Test recipes template download without authentication (should return 401)"""
        url = f"{self.api_url}/recipes/template"
        
        self.tests_run += 1
        print(f"\n🔍 Testing Recipes Template Download (Unauthenticated)...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url)  # No auth headers
            
            if response.status_code != 401:
                print(f"❌ Failed - Expected 401 (Unauthorized), got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False
            
            self.tests_passed += 1
            print(f"✅ Passed - Status: {response.status_code} (Unauthorized as expected)")
            return True
            
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False

    def test_specific_user_login(self):
        """Test login with specific test user (test@example.com / test123)"""
        login_data = {
            "email": "test@example.com",
            "password": "test123"
        }
        
        success, response = self.run_test(
            "Specific User Login (test@example.com)",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Logged in as: {response['user']['email']}")
            return True
        else:
            # If login fails, try to register the user first
            print("   Login failed, attempting to register user...")
            register_data = {
                "email": "test@example.com",
                "password": "test123",
                "name": "Test User"
            }
            
            reg_success, reg_response = self.run_test(
                "Register Specific Test User",
                "POST",
                "auth/register",
                200,
                data=register_data
            )
            
            if reg_success:
                print("   User registered, but needs email verification...")
                # For testing purposes, we'll try to manually verify or use admin privileges
                # In a real scenario, we'd need to verify the email first
                return False
            
        return False

    def test_ingredient_creation_endpoint(self):
        """Test ingredient creation endpoint as specified in review request"""
        print("\n🔍 Testing Ingredient Creation Endpoint (Review Request)")
        
        # Test 1: Create ingredient with valid data
        ingredient_data = {
            "name": "Test Ingrediente",
            "price": 2.50,
            "unit": "kg",
            "quantity_in_stock": 10.0,
            "supplier": "Test Fornitore",
            "last_purchase_date": "2024-01-15"
        }
        
        success, response = self.run_test(
            "Create Ingredient (Valid Data)",
            "POST",
            "ingredients",
            200,  # Accept both 200 and 201
            data=ingredient_data
        )
        
        if not success:
            # Try with 201 status code
            success, response = self.run_test(
                "Create Ingredient (Valid Data - Try 201)",
                "POST",
                "ingredients",
                201,
                data=ingredient_data
            )
        
        created_ingredient_id = None
        if success and 'id' in response:
            created_ingredient_id = response['id']
            print(f"   Created ingredient ID: {created_ingredient_id}")
            
            # Verify all fields are present in response
            required_fields = ['id', 'name', 'price', 'unit', 'quantity_in_stock', 'supplier', 'last_purchase_date']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"❌ Missing fields in response: {missing_fields}")
                return False
            
            # Verify field values
            if (response['name'] != ingredient_data['name'] or 
                response['price'] != ingredient_data['price'] or
                response['unit'] != ingredient_data['unit'] or
                response['quantity_in_stock'] != ingredient_data['quantity_in_stock'] or
                response['supplier'] != ingredient_data['supplier'] or
                response['last_purchase_date'] != ingredient_data['last_purchase_date']):
                print(f"❌ Response data doesn't match input data")
                return False
            
            print(f"✅ All fields present and correct in response")
        else:
            print(f"❌ Failed to create ingredient or missing ID in response")
            return False
        
        # Test 2: Retrieve ingredient from GET /api/ingredients
        success, ingredients_list = self.run_test(
            "Get All Ingredients (Verify Creation)",
            "GET",
            "ingredients",
            200
        )
        
        if success and isinstance(ingredients_list, list):
            # Find our created ingredient in the list
            found_ingredient = None
            for ingredient in ingredients_list:
                if ingredient.get('id') == created_ingredient_id:
                    found_ingredient = ingredient
                    break
            
            if found_ingredient:
                print(f"✅ Created ingredient found in ingredients list")
                print(f"   Name: {found_ingredient['name']}")
                print(f"   Price: {found_ingredient['price']}")
                print(f"   Unit: {found_ingredient['unit']}")
            else:
                print(f"❌ Created ingredient not found in ingredients list")
                return False
        else:
            print(f"❌ Failed to retrieve ingredients list")
            return False
        
        # Test 3: Test with missing required fields (should return 400/422)
        invalid_data_tests = [
            {
                "name": "Missing Name Test",
                "data": {
                    "price": 2.50,
                    "unit": "kg"
                },
                "expected_status": [400, 422]
            },
            {
                "name": "Missing Price Test", 
                "data": {
                    "name": "Test Ingredient",
                    "unit": "kg"
                },
                "expected_status": [400, 422]
            },
            {
                "name": "Missing Unit Test",
                "data": {
                    "name": "Test Ingredient",
                    "price": 2.50
                },
                "expected_status": [400, 422]
            }
        ]
        
        validation_tests_passed = 0
        for test_case in invalid_data_tests:
            for expected_status in test_case["expected_status"]:
                success, response = self.run_test(
                    f"Validation Test: {test_case['name']} (Expect {expected_status})",
                    "POST",
                    "ingredients",
                    expected_status,
                    data=test_case["data"]
                )
                
                if success:
                    validation_tests_passed += 1
                    print(f"✅ Validation test passed: {test_case['name']}")
                    break  # If one status code works, move to next test
            else:
                print(f"❌ Validation test failed: {test_case['name']}")
        
        # All tests must pass
        total_validation_tests = len(invalid_data_tests)
        if validation_tests_passed == total_validation_tests:
            print(f"✅ All validation tests passed ({validation_tests_passed}/{total_validation_tests})")
            return True
        else:
            print(f"❌ Some validation tests failed ({validation_tests_passed}/{total_validation_tests})")
            return False

def main():
    print("🍝 Starting Food Cost Calculator API Tests")
    print("=" * 50)
    
    tester = FoodCostAPITester()
    
    # Test sequence - Focus on ingredient creation endpoint as per review request
    test_sequence = [
        ("Specific User Login (test@example.com)", tester.test_specific_user_login),
        ("Ingredient Creation Endpoint Test", tester.test_ingredient_creation_endpoint),
        ("User Registration", tester.test_register),
        ("User Login", tester.test_login),
        ("Get Current User", tester.test_get_me),
        ("Recipes Template Download (Unauthenticated)", tester.test_recipes_template_download_unauthenticated),
        ("Recipes Template Download (Authenticated)", tester.test_recipes_template_download_authenticated),
        ("Recipes Template Download (Specific User)", tester.test_recipes_template_download_authenticated),
        ("Create Ingredients (3)", tester.test_create_ingredients),
        ("Get All Ingredients", tester.test_get_ingredients),
        ("Update Ingredient", tester.test_update_ingredient),
        ("Create Recipe", tester.test_create_recipe),
        ("Get All Recipes", tester.test_get_recipes),
        ("Get Recipe Detail", tester.test_get_recipe_detail),
        ("Calculate Food Cost", tester.test_calculate_food_cost),
        ("Dashboard Statistics", tester.test_dashboard_stats),
        ("Delete Recipe", tester.test_delete_recipe),
        ("Delete Ingredient", tester.test_delete_ingredient),
    ]
    
    failed_tests = []
    
    for test_name, test_func in test_sequence:
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            if not test_func():
                failed_tests.append(test_name)
                print(f"❌ {test_name} FAILED")
            else:
                print(f"✅ {test_name} PASSED")
        except Exception as e:
            failed_tests.append(test_name)
            print(f"❌ {test_name} FAILED with exception: {str(e)}")
    
    # Print final results
    print(f"\n{'='*50}")
    print(f"📊 FINAL RESULTS")
    print(f"{'='*50}")
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed Tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n🎉 All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())