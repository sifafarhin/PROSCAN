# 🔍 ProScan – Smart Inspection & Scanning System

**ProScan** is an intelligent inspection and scanning application designed to simplify inspection workflows, streamline data collection, and support efficient analysis and reporting.

The application combines a modern web interface with backend services, AI-powered capabilities, and rule-based inspection logic to make inspection management more organized and efficient.

## 🚀 Key Features

- **Smart Scanning:** Supports inspection and scanning workflows.
- **AI Integration:** Gemini AI integration for AI-assisted processing.
- **Inspection Management:** Create, manage, and track inspections.
- **Analytics Dashboard:** Visualize inspection-related information and statistics.
- **Automated Rule Engine:** Rule-based inspection evaluation and processing.
- **Mobile Scanning:** Mobile inspection event handling and scanning support.
- **Reports:** Access inspection reports and related information.
- **Manufacturer Management:** Dedicated manufacturer management interface.
- **Modern UI:** Responsive interface with a clean dashboard experience.

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- REST API

### AI & Processing
- Google Gemini AI
- OpenCV
- Custom Rule Engine

## 📁 Project Structure

```text
ProScan/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   │       ├── ai/
│   │       ├── rules/
│   │       └── storage/
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
│
├── frontend/
│   ├── client/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── api/
│   │   │   ├── assets/
│   │   │   ├── components/
│   │   │   ├── config/
│   │   │   ├── layouts/
│   │   │   ├── pages/
│   │   │   └── services/
│   │   ├── package.json
│   │   └── vite.config.js
│   │
│   └── package.json
│
└── .gitignore
```

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sifafarhin/PROSCAN.git
```

```bash
cd PROSCAN
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables.

Example:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
```

Use the exact variable names expected by your backend configuration.

Start the backend using the appropriate script defined in `backend/package.json`.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend/client
npm install
```

Start the frontend using the development script defined in `frontend/client/package.json`.

### 4. Open the Application

Once both services are running, open the local frontend URL provided by Vite in your terminal.

## 🔐 Environment Variables

Sensitive configuration values such as API keys, database credentials, and authentication secrets should be stored in environment variables.

**Never commit your `.env` files or expose API keys in the repository.**

## 🔮 Future Enhancements

- Enhanced AI-based inspection analysis.
- Advanced reporting and analytics.
- Improved mobile inspection experience.
- Additional automation in inspection workflows.
- Enhanced data visualization.

## 👩‍💻 Author

**Sifa Farhin**

GitHub: [@sifafarhin](https://github.com/sifafarhin)

## 📄 License

License information will be added in a future update.

---

⭐ If you find this project interesting, consider giving the repository a star!

**ProScan – Making Inspection Smarter.**
