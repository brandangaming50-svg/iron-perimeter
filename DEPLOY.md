# Online server and APK

## 1. Put the project on GitHub (Termux)
    pkg install git gh
    gh auth login
    cd ~/android-fps-arena
    git config --global user.name "YOUR NAME"
    git config --global user.email "YOUR EMAIL"
    git init -b main && git add . && git commit -m "Iron Perimeter"
    gh repo create iron-perimeter --private --source=. --push

## 2. Host the server
On a Node host such as Render, create a Web Service from the repository.
Build command: `npm install`. Start command: `npm run server`.
Check the host's current free plan and limits first. Copy the address it gives you.

## 3. Build the debug APK
On GitHub: Settings > Secrets and variables > Actions > Variables > add SERVER_URL = wss://YOUR-ADDRESS
Then Actions > Build APK > Run workflow. Download iron-perimeter-debug-apk, unzip it and install app-debug.apk.
The app needs a wss:// (secure) server; a ws:// hotspot address works only in the browser version.

## 4. Release APK (later)
A release APK must be signed with your own key (`keytool -genkeypair -keystore release.jks -alias iron -keyalg RSA -validity 10000`).
Keep the key and password backed up and never commit them. The workflow builds debug only for now.
