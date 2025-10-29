#!/usr/bin/env python3
"""
Verification script for AgentSession upgrade
Tests that the new AgentSession implementation is working correctly.
"""

import sys
import os
from pathlib import Path

def check_python_version():
    """Check Python version is 3.9+"""
    print("🔍 Checking Python version...")
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 9):
        print(f"❌ Python {version.major}.{version.minor} detected. Need Python 3.9+")
        return False
    print(f"✅ Python {version.major}.{version.minor}.{version.micro}")
    return True

def check_imports():
    """Check required imports are available"""
    print("\n🔍 Checking required imports...")
    
    required_imports = [
        ("livekit.agents", "AgentSession", "livekit-agents"),
        ("livekit.agents", "Agent", "livekit-agents"),
        ("livekit.agents", "transcription", "livekit-agents"),
        ("livekit.plugins.deepgram", "STT", "livekit-agents[deepgram]"),
    ]
    
    all_good = True
    for module_name, attr_name, package in required_imports:
        try:
            module = __import__(module_name, fromlist=[attr_name])
            getattr(module, attr_name)
            print(f"✅ {module_name}.{attr_name}")
        except ImportError as e:
            print(f"❌ {module_name}.{attr_name} - Missing package: {package}")
            print(f"   Install with: pip install {package}")
            all_good = False
        except AttributeError as e:
            print(f"❌ {module_name}.{attr_name} - Outdated version")
            print(f"   Update with: pip install {package} --upgrade")
            all_good = False
    
    return all_good

def check_env_file():
    """Check .env.local exists and has required keys"""
    print("\n🔍 Checking environment configuration...")
    
    env_path = Path(".env.local")
    if not env_path.exists():
        print("❌ .env.local not found")
        print("   Create from: cp env.local.example .env.local")
        return False
    
    print("✅ .env.local exists")
    
    # Check for required environment variables
    required_vars = [
        "LIVEKIT_URL",
        "LIVEKIT_API_KEY",
        "LIVEKIT_API_SECRET",
        "DEEPGRAM_API_KEY",
    ]
    
    env_content = env_path.read_text()
    all_good = True
    
    for var in required_vars:
        if var in env_content and not env_content.split(var)[1].split('\n')[0].strip() in ['=', '=your', '=wss://your']:
            print(f"✅ {var} is set")
        else:
            print(f"❌ {var} is not set or has placeholder value")
            all_good = False
    
    return all_good

def check_agent_code():
    """Check agent.py has AgentSession implementation"""
    print("\n🔍 Checking agent.py implementation...")
    
    agent_path = Path("agent.py")
    if not agent_path.exists():
        print("❌ agent.py not found")
        return False
    
    agent_code = agent_path.read_text()
    
    checks = [
        ("AgentSession", "AgentSession class imported"),
        ("class TranscriptionAgent(Agent)", "TranscriptionAgent class defined"),
        ("on_user_speech_committed", "Final transcript handler defined"),
        ("on_user_speech_provisional", "Interim transcript handler defined"),
        ('stt="deepgram/nova-3', "Deepgram plugin configured"),
    ]
    
    all_good = True
    for check_str, description in checks:
        if check_str in agent_code:
            print(f"✅ {description}")
        else:
            print(f"❌ {description} - not found in agent.py")
            all_good = False
    
    # Check for old implementation patterns
    old_patterns = [
        ("@ctx.room.on(\"track_subscribed\")", "Old manual track subscription"),
        ("rtc.AudioStream(track)", "Old manual audio stream"),
    ]
    
    for pattern, description in old_patterns:
        if pattern in agent_code:
            print(f"⚠️  Warning: Found {description} - may be using old pattern")
            all_good = False
    
    return all_good

def check_dependencies():
    """Check pyproject.toml has correct dependencies"""
    print("\n🔍 Checking pyproject.toml...")
    
    pyproject_path = Path("pyproject.toml")
    if not pyproject_path.exists():
        print("❌ pyproject.toml not found")
        return False
    
    pyproject_content = pyproject_path.read_text()
    
    checks = [
        ("livekit-agents[deepgram]", "Correct dependency format"),
        ("~=1.2", "Version constraint"),
    ]
    
    all_good = True
    for check_str, description in checks:
        if check_str in pyproject_content:
            print(f"✅ {description}")
        else:
            print(f"⚠️  {description} - not found (may be okay if using alternative format)")
    
    return all_good

def print_summary(results):
    """Print summary of verification"""
    print("\n" + "="*60)
    print("📊 VERIFICATION SUMMARY")
    print("="*60)
    
    all_passed = all(results.values())
    
    for check_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status}: {check_name}")
    
    print("="*60)
    
    if all_passed:
        print("\n🎉 All checks passed! AgentSession upgrade is complete.")
        print("\n📝 Next steps:")
        print("1. Start the Node.js server: npm start")
        print("2. Start the Python agent: python agent.py dev")
        print("3. Open http://localhost:3000 and test transcription")
        return True
    else:
        print("\n⚠️  Some checks failed. Please fix the issues above.")
        print("\n💡 Common fixes:")
        print("1. Update dependencies: pip install -e . --upgrade")
        print("2. Configure environment: cp env.local.example .env.local")
        print("3. Check agent.py matches the new implementation")
        return False

def main():
    """Run all verification checks"""
    print("🚀 LiveKit Transcribe - AgentSession Verification")
    print("="*60)
    print("This script verifies the AgentSession upgrade (v0.2.0)")
    print("="*60 + "\n")
    
    results = {
        "Python Version": check_python_version(),
        "Required Imports": check_imports(),
        "Environment File": check_env_file(),
        "Agent Code": check_agent_code(),
        "Dependencies": check_dependencies(),
    }
    
    success = print_summary(results)
    
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()

