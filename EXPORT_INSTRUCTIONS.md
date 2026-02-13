# How to Export and Share This Project

## Option 1: Create a ZIP File (Recommended for Quick Sharing)

### On Windows (PowerShell):
```powershell
# Navigate to the parent directory of your project
cd ..

# Create a zip file excluding node_modules and other unnecessary files
Compress-Archive -Path "finance-management-system\*" -DestinationPath "finance-management-system-export.zip" -Force
```

### On Mac/Linux:
```bash
# Navigate to the parent directory of your project
cd ..

# Create a zip file excluding node_modules
zip -r finance-management-system-export.zip finance-management-system -x "*/node_modules/*" "*/dist/*" "*.sqlite" "*.log" ".DS_Store"
```

**Note:** After creating the zip, your friend will need to:
1. Extract the zip file
2. Run `npm install` in both `backend` and `frontend` folders
3. Follow the setup instructions in README.md

## Option 2: Use Git (Best for Version Control)

If you're using Git:

1. **Initialize Git repository** (if not already done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```

2. **Share via GitHub/GitLab/Bitbucket**:
   - Create a new repository on your preferred platform
   - Push your code:
     ```bash
     git remote add origin <your-repo-url>
     git push -u origin main
     ```
   - Share the repository URL with your friend

3. **Your friend can clone it**:
   ```bash
   git clone <your-repo-url>
   cd finance-management-system
   ```

## Option 3: Manual File Copy (Simple but Large)

1. Copy the entire project folder
2. **Before sharing, delete**:
   - All `node_modules` folders (in both `backend` and `frontend`)
   - `dist` folders if they exist
   - `database.sqlite` file (your friend will create a new one)
   - Any `.log` files

3. Share the folder via:
   - USB drive
   - Cloud storage (Google Drive, Dropbox, etc.)
   - File sharing service

## What Your Friend Needs to Do After Receiving the Project

### 🚀 EASIEST WAY: Use the One-Click Launcher!

**For Windows users:**
- Simply **double-click `START.bat`** in the project root folder
- The script will automatically:
  - Check and install dependencies if needed
  - Start both servers
  - Open the browser to http://localhost:5173
- Two command windows will open - keep them open while using the app

**For Mac/Linux users:**
- Make the script executable first:
  ```bash
  chmod +x START.sh
  ```
- Then run it:
  ```bash
  ./START.sh
  ```

### Manual Setup (Alternative)

If you prefer to set up manually:

1. **Extract/Clone** the project
2. **Install backend dependencies**:
   ```bash
   cd backend
   npm install
   ```
3. **Install frontend dependencies**:
   ```bash
   cd ../frontend
   npm install
   ```
4. **Start the backend** (from `backend` folder):
   ```bash
   npm run dev
   ```
5. **Start the frontend** (from `frontend` folder):
   ```bash
   npm run dev
   ```

The database will be created automatically when the backend starts for the first time.
