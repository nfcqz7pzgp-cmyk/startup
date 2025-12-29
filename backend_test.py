#!/usr/bin/env python3
"""
Aegis Backend API Testing Suite
Tests all backend endpoints for the Aegis self-discipline app
"""

import requests
import json
import base64
import time
from datetime import datetime
import os

# Get backend URL from frontend env
BACKEND_URL = "https://aegis-focus.preview.emergentagent.com/api"

class AegisAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.token = None
        self.user_id = None
        self.session_id = None
        self.photo_id = None
        self.goal_id = None
        
        # Test data
        self.test_email = "john.doe@example.com"
        self.test_password = "SecurePass123!"
        self.test_name = "John Doe"
        
        print(f"🚀 Starting Aegis API Tests")
        print(f"📡 Backend URL: {self.base_url}")
        print("=" * 60)

    def test_health_check(self):
        """Test health endpoint"""
        print("\n🏥 Testing Health Check...")
        try:
            response = requests.get(f"{self.base_url}/health", timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "healthy":
                    print("✅ Health check passed")
                    return True
                else:
                    print("❌ Health check failed - wrong status")
                    return False
            else:
                print(f"❌ Health check failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Health check error: {str(e)}")
            return False

    def test_user_registration(self):
        """Test user registration"""
        print("\n👤 Testing User Registration...")
        try:
            payload = {
                "email": self.test_email,
                "password": self.test_password,
                "name": self.test_name
            }
            
            response = requests.post(f"{self.base_url}/auth/register", 
                                   json=payload, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.token = data["token"]
                    self.user_id = data["user"]["_id"]
                    print("✅ Registration successful")
                    return True
                else:
                    print("❌ Registration failed - missing token or user")
                    return False
            else:
                print(f"❌ Registration failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Registration error: {str(e)}")
            return False

    def test_user_login(self):
        """Test user login"""
        print("\n🔐 Testing User Login...")
        try:
            payload = {
                "email": self.test_email,
                "password": self.test_password
            }
            
            response = requests.post(f"{self.base_url}/auth/login", 
                                   json=payload, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.token = data["token"]  # Update token
                    print("✅ Login successful")
                    return True
                else:
                    print("❌ Login failed - missing token or user")
                    return False
            else:
                print(f"❌ Login failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Login error: {str(e)}")
            return False

    def test_get_current_user(self):
        """Test get current user endpoint"""
        print("\n👥 Testing Get Current User...")
        try:
            params = {"token": self.token}
            response = requests.get(f"{self.base_url}/auth/me", 
                                  params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "user" in data:
                    print("✅ Get current user successful")
                    return True
                else:
                    print("❌ Get current user failed - missing user")
                    return False
            else:
                print(f"❌ Get current user failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Get current user error: {str(e)}")
            return False

    def test_goal_categories(self):
        """Test get goal categories"""
        print("\n📋 Testing Goal Categories...")
        try:
            response = requests.get(f"{self.base_url}/goals/categories", timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "categories" in data and len(data["categories"]) > 0:
                    print("✅ Goal categories retrieved successfully")
                    return True
                else:
                    print("❌ Goal categories failed - no categories")
                    return False
            else:
                print(f"❌ Goal categories failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Goal categories error: {str(e)}")
            return False

    def test_onboarding(self):
        """Test onboarding completion"""
        print("\n🎯 Testing Onboarding...")
        try:
            payload = {
                "selected_goals": ["Study/Learning", "Coding/Development"],
                "strictness_level": "medium",
                "custom_goal": "Meditation Practice"
            }
            
            params = {"token": self.token}
            response = requests.post(f"{self.base_url}/onboarding/complete", 
                                   json=payload, params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    print("✅ Onboarding completed successfully")
                    return True
                else:
                    print("❌ Onboarding failed - not successful")
                    return False
            else:
                print(f"❌ Onboarding failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Onboarding error: {str(e)}")
            return False

    def test_get_goals(self):
        """Test get user goals"""
        print("\n🎯 Testing Get Goals...")
        try:
            params = {"token": self.token}
            response = requests.get(f"{self.base_url}/goals", 
                                  params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "goals" in data:
                    goals = data["goals"]
                    if len(goals) > 0:
                        self.goal_id = goals[0]["_id"]  # Store first goal ID for session testing
                        print(f"✅ Goals retrieved successfully ({len(goals)} goals)")
                        return True
                    else:
                        print("❌ No goals found after onboarding")
                        return False
                else:
                    print("❌ Get goals failed - missing goals")
                    return False
            else:
                print(f"❌ Get goals failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Get goals error: {str(e)}")
            return False

    def test_create_goal(self):
        """Test create custom goal"""
        print("\n➕ Testing Create Goal...")
        try:
            payload = {
                "name": "Morning Workout",
                "category": "fitness",
                "icon": "dumbbell"
            }
            
            params = {"token": self.token}
            response = requests.post(f"{self.base_url}/goals", 
                                   json=payload, params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "goal" in data:
                    print("✅ Goal created successfully")
                    return True
                else:
                    print("❌ Create goal failed - missing goal")
                    return False
            else:
                print(f"❌ Create goal failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Create goal error: {str(e)}")
            return False

    def test_start_session(self):
        """Test start session"""
        print("\n▶️ Testing Start Session...")
        try:
            if not self.goal_id:
                print("❌ Cannot start session - no goal ID available")
                return False
                
            payload = {
                "goal_id": self.goal_id,
                "goal_name": "Study/Learning",
                "duration_minutes": 60
            }
            
            params = {"token": self.token}
            response = requests.post(f"{self.base_url}/sessions/start", 
                                   json=payload, params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "session" in data:
                    self.session_id = data["session"]["_id"]
                    print("✅ Session started successfully")
                    return True
                else:
                    print("❌ Start session failed - missing session")
                    return False
            else:
                print(f"❌ Start session failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Start session error: {str(e)}")
            return False

    def test_get_active_session(self):
        """Test get active session"""
        print("\n🔍 Testing Get Active Session...")
        try:
            params = {"token": self.token}
            response = requests.get(f"{self.base_url}/sessions/active", 
                                  params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "session" in data:
                    session = data["session"]
                    if session and session.get("status") == "active":
                        print("✅ Active session retrieved successfully")
                        return True
                    elif session is None:
                        print("⚠️ No active session found (this might be expected)")
                        return True
                    else:
                        print("❌ Active session has wrong status")
                        return False
                else:
                    print("❌ Get active session failed - missing session")
                    return False
            else:
                print(f"❌ Get active session failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Get active session error: {str(e)}")
            return False

    def test_complete_session(self):
        """Test complete session"""
        print("\n✅ Testing Complete Session...")
        try:
            if not self.session_id:
                print("❌ Cannot complete session - no session ID available")
                return False
                
            params = {"token": self.token, "session_id": self.session_id}
            response = requests.post(f"{self.base_url}/sessions/complete", 
                                   params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    print("✅ Session completed successfully")
                    return True
                else:
                    print("❌ Complete session failed - not successful")
                    return False
            else:
                print(f"❌ Complete session failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Complete session error: {str(e)}")
            return False

    def create_test_image_base64(self):
        """Create a simple test image in base64 format"""
        # Create a minimal JPEG image (1x1 pixel red square)
        # This is a valid JPEG header + minimal data
        jpeg_data = b'\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00\xff\xdb\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\t\t\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a\x1f\x1e\x1d\x1a\x1c\x1c $.\' ",#\x1c\x1c(7),01444\x1f\'9=82<.342\xff\xc0\x00\x11\x08\x00\x01\x00\x01\x01\x01\x11\x00\x02\x11\x01\x03\x11\x01\xff\xc4\x00\x14\x00\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x08\xff\xc4\x00\x14\x10\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\xff\xda\x00\x0c\x03\x01\x00\x02\x11\x03\x11\x00\x3f\x00\xaa\xff\xd9'
        return base64.b64encode(jpeg_data).decode('utf-8')

    def test_upload_photo(self):
        """Test photo upload"""
        print("\n📸 Testing Photo Upload...")
        try:
            if not self.session_id:
                print("❌ Cannot upload photo - no session ID available")
                return False
                
            # Create test image
            test_image_b64 = self.create_test_image_base64()
            
            payload = {
                "session_id": self.session_id,
                "image_base64": test_image_b64,
                "mime_type": "image/jpeg"
            }
            
            params = {"token": self.token}
            response = requests.post(f"{self.base_url}/photos/upload", 
                                   json=payload, params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "photo_id" in data:
                    self.photo_id = data["photo_id"]
                    print("✅ Photo uploaded successfully")
                    return True
                else:
                    print("❌ Photo upload failed - missing photo_id")
                    return False
            else:
                print(f"❌ Photo upload failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Photo upload error: {str(e)}")
            return False

    def test_verify_photo(self):
        """Test AI photo verification"""
        print("\n🤖 Testing AI Photo Verification...")
        try:
            if not self.photo_id:
                print("❌ Cannot verify photo - no photo ID available")
                return False
                
            params = {"token": self.token, "photo_id": self.photo_id}
            response = requests.post(f"{self.base_url}/photos/verify", 
                                   params=params, timeout=30)  # Longer timeout for AI
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "verification" in data:
                    verification = data["verification"]
                    print(f"✅ Photo verification completed")
                    print(f"   Verified: {verification.get('verified', 'Unknown')}")
                    print(f"   Confidence: {verification.get('confidence', 'Unknown')}")
                    print(f"   Feedback: {verification.get('feedback', 'No feedback')}")
                    return True
                else:
                    print("❌ Photo verification failed - missing verification")
                    return False
            else:
                print(f"❌ Photo verification failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Photo verification error: {str(e)}")
            return False

    def test_ai_checkin(self):
        """Test AI daily check-in"""
        print("\n🧠 Testing AI Check-in...")
        try:
            payload = {
                "mood": "motivated",
                "urge_level": 3,
                "notes": "Feeling good today, ready to focus on my goals"
            }
            
            params = {"token": self.token}
            response = requests.post(f"{self.base_url}/ai/checkin", 
                                   json=payload, params=params, timeout=30)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "ai_response" in data and data.get("saved"):
                    print("✅ AI check-in successful")
                    print(f"   AI Response: {data['ai_response']}")
                    return True
                else:
                    print("❌ AI check-in failed - missing response or not saved")
                    return False
            else:
                print(f"❌ AI check-in failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ AI check-in error: {str(e)}")
            return False

    def test_ai_urge_support(self):
        """Test AI urge support"""
        print("\n🆘 Testing AI Urge Support...")
        try:
            payload = {
                "trigger": "social media notification",
                "intensity": 7,
                "notes": "Feeling strong urge to check social media while studying"
            }
            
            params = {"token": self.token}
            response = requests.post(f"{self.base_url}/ai/urge", 
                                   json=payload, params=params, timeout=30)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "support" in data and "urge_id" in data:
                    print("✅ AI urge support successful")
                    print(f"   Support Message: {data['support']}")
                    return True
                else:
                    print("❌ AI urge support failed - missing support or urge_id")
                    return False
            else:
                print(f"❌ AI urge support failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ AI urge support error: {str(e)}")
            return False

    def test_activity_timeline(self):
        """Test activity timeline"""
        print("\n📊 Testing Activity Timeline...")
        try:
            params = {"token": self.token}
            response = requests.get(f"{self.base_url}/activity/timeline", 
                                  params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                if "activities" in data:
                    activities = data["activities"]
                    print(f"✅ Activity timeline retrieved ({len(activities)} activities)")
                    return True
                else:
                    print("❌ Activity timeline failed - missing activities")
                    return False
            else:
                print(f"❌ Activity timeline failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Activity timeline error: {str(e)}")
            return False

    def test_stats(self):
        """Test user stats"""
        print("\n📈 Testing User Stats...")
        try:
            params = {"token": self.token}
            response = requests.get(f"{self.base_url}/stats", 
                                  params=params, timeout=10)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.json()}")
            
            if response.status_code == 200:
                data = response.json()
                expected_fields = ["streak_days", "total_sessions", "total_photos_verified", 
                                 "total_checkins", "total_focus_minutes", "week_sessions"]
                if all(field in data for field in expected_fields):
                    print("✅ User stats retrieved successfully")
                    return True
                else:
                    print("❌ User stats failed - missing required fields")
                    return False
            else:
                print(f"❌ User stats failed - status {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ User stats error: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🧪 AEGIS BACKEND API TEST SUITE")
        print("=" * 60)
        
        tests = [
            ("Health Check", self.test_health_check),
            ("User Registration", self.test_user_registration),
            ("User Login", self.test_user_login),
            ("Get Current User", self.test_get_current_user),
            ("Goal Categories", self.test_goal_categories),
            ("Onboarding", self.test_onboarding),
            ("Get Goals", self.test_get_goals),
            ("Create Goal", self.test_create_goal),
            ("Start Session", self.test_start_session),
            ("Get Active Session", self.test_get_active_session),
            ("Complete Session", self.test_complete_session),
            ("Upload Photo", self.test_upload_photo),
            ("Verify Photo (AI)", self.test_verify_photo),
            ("AI Check-in", self.test_ai_checkin),
            ("AI Urge Support", self.test_ai_urge_support),
            ("Activity Timeline", self.test_activity_timeline),
            ("User Stats", self.test_stats),
        ]
        
        results = {}
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            try:
                result = test_func()
                results[test_name] = result
                if result:
                    passed += 1
                time.sleep(1)  # Brief pause between tests
            except Exception as e:
                print(f"❌ {test_name} crashed: {str(e)}")
                results[test_name] = False
        
        # Summary
        print("\n" + "=" * 60)
        print("📋 TEST SUMMARY")
        print("=" * 60)
        
        for test_name, result in results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{status} {test_name}")
        
        print(f"\n🎯 Results: {passed}/{total} tests passed ({passed/total*100:.1f}%)")
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! Aegis backend is working correctly.")
        else:
            print(f"⚠️  {total-passed} tests failed. Check the logs above for details.")
        
        return results

if __name__ == "__main__":
    tester = AegisAPITester()
    results = tester.run_all_tests()