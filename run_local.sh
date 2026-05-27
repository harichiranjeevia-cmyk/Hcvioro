#!/bin/bash

# VIORA Retail Edge - Local Operations Utility Script
# This shell script helps you execute dev builds, PWA compilations,
# and synchronize native Android platforms in your local developer machine.

# Colors for elegant terminal responses
GREEN='\033[0;32m'
SKY='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${SKY}===============================================${NC}"
echo -e "${GREEN}       VIORA RETAIL EDGE LOCAL UTILITY         ${NC}"
echo -e "${SKY}===============================================${NC}"

show_help() {
    echo -e "Usage: ./run_local.sh [command]"
    echo ""
    echo -e "Commands:"
    echo -e "  ${GREEN}setup${NC}       - Install local package dependencies (npm install)"
    echo -e "  ${GREEN}dev${NC}         - Run standard Vite local development server on port 3000"
    echo -e "  ${GREEN}build${NC}       - Compile production static PWA web elements to 'dist/'"
    echo -e "  ${GREEN}sync${NC}        - Compile PWA & synchronize with the native Android layer"
    echo -e "  ${GREEN}apk${NC}         - Compile web assets and instruct Gradle to assemble the production APK"
    echo -e "  ${GREEN}open${NC}        - Boot up Android Studio mapped directly to this project"
    echo -e "  ${GREEN}help${NC}        - Show this operations log"
}

if [ -z "$1" ]; then
    show_help
    exit 0
fi

case "$1" in
    setup)
        echo -e "${YELLOW}[SYSTEM] Provisioning local npm packages...${NC}"
        npm install
        echo -e "${GREEN}[SUCCESS] Node dependencies resolved.${NC}"
        ;;
    dev)
        echo -e "${YELLOW}[SYSTEM] Booting up high-performance development workspace...${NC}"
        npm run dev
        ;;
    build)
        echo -e "${YELLOW}[SYSTEM] Compiling production static web assets...${NC}"
        npm run build
        echo -e "${GREEN}[SUCCESS] Web assets written into 'dist/' folder.${NC}"
        ;;
    sync)
        echo -e "${YELLOW}[SYSTEM] Syncing web components into local Android assets...${NC}"
        npm run build
        npx cap sync android
        echo -e "${GREEN}[SUCCESS] Native synchronization sequence finalized.${NC}"
        ;;
    apk)
        echo -e "${YELLOW}[SYSTEM] Triggering local production APK assembly...${NC}"
        npm run build
        npx cap sync android
        if [ -d "android" ]; then
            cd android
            echo -e "${YELLOW}[SYSTEM] Running local Gradle daemon...${NC}"
            ./gradlew assembleDebug
            if [ $? -eq 0 ]; then
                echo -e "${GREEN}[SUCCESS] Debug APK compiled successfully!${NC}"
                echo -e "${SKY}[OUTPUT] Target location: android/app/build/outputs/apk/debug/app-debug.apk${NC}"
            else
                echo -e "${RED}[ERROR] Local Gradle build failed. Ensure Android SDK is installed.${NC}"
            fi
            cd ..
        else
            echo -e "${RED}[ERROR] Android platform foldering missing. Run 'npx cap add android' first.${NC}"
        fi
        ;;
    open)
        echo -e "${YELLOW}[SYSTEM] Opening complete project workspace in Android Studio...${NC}"
        npx cap open android
        ;;
    *)
        show_help
        ;;
esac
