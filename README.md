# BITE AI - Dental Image Analysis Platform

> 📚 **[View Complete Documentation Index](DOCS_INDEX.md)** - Start here for all documentation!

An AI-powered dental imaging platform that helps dentists analyze X-rays, provide diagnoses, and manage patient care with intelligent automation.

## 🚀 Features

### For Patients
- **Upload Dental Images**: Easy drag-and-drop X-ray image upload
- **AI-Powered Analysis**: Instant AI diagnosis with confidence scores
- **View Results**: Access detailed diagnoses, findings, and recommendations
- **Appointment Booking**: Schedule appointments with dentists
- **Medical History**: Maintain comprehensive dental records
- **Secure Messaging**: Direct communication with healthcare providers

### For Dentists
- **Dashboard**: Overview of patients, appointments, and pending reviews
- **AI Verification**: Review and validate AI-generated diagnoses
- **Patient Management**: Access complete patient records and history
- **Appointment Management**: Handle scheduling and patient visits
- **Analytics**: Track diagnostic accuracy and performance metrics
- **Messaging System**: Communicate with patients securely

### AI/ML Capabilities
- **Disease Detection**: Identifies cavities, gum disease, and other conditions
- **Severity Assessment**: Classifies conditions as Normal, Mild, Moderate, or Severe
- **Confidence Scoring**: Provides transparency in AI predictions
- **Heatmap Generation**: Visual indication of problem areas
- **Continuous Learning**: Improves accuracy with dentist feedback

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+
- PostgreSQL 12+ (or SQLite for development)
- pip (Python package manager)
- npm (Node package manager)

## 🛠️ Technology Stack

### Backend
- **Framework**: Django 4.2 + Django REST Framework
- **Database**: PostgreSQL (Production) / SQLite (Development)
- **Authentication**: JWT (JSON Web Tokens)
- **Task Queue**: Celery with Redis
- **PDF Generation**: WeasyPrint
- **API Documentation**: DRF's built-in tools

### Frontend
- **Framework**: React 18.2 with TypeScript
- **Routing**: React Router v6
- **State Management**: Zustand + React Query
- **UI Components**: Headless UI + Heroicons
- **Styling**: Tailwind CSS
- **Forms**: React Hook Form + Zod validation
- **Animations**: Framer Motion
- **Charts**: Chart.js + React Chart.js 2

### ML Service
- **Framework**: FastAPI
- **ML Library**: TensorFlow/Keras
- **Image Processing**: OpenCV, Pillow
- **Model**: Custom CNN for dental disease classification
- **Styling**: TailwindCSS
- **UI Components**: HeadlessUI + Heroicons
- **Animations**: Framer Motion
- **Forms**: React Hook Form + Zod validation

### ML Service
- **Framework**: PyTorch
- **Models**: Custom CNN for dental image analysis
- **Image Processing**: OpenCV, Pillow
- **API**: FastAPI (for ML inference endpoints)

## 📦 Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd "Main FYP"
```

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Create superuser (admin account)
python manage.py createsuperuser

# Start development server
python manage.py runserver
```

### 3. Frontend Setup
```bash
# Navigate to frontend directory (open new terminal)
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### 4. ML Service Setup (Optional)
```bash
# Navigate to ml-service directory
cd ml-service

# Install dependencies
pip install -r requirements.txt

# Start ML service
python main.py
```

## 🚀 Running the Application

### Development Mode

1. **Start Backend** (Terminal 1):
```bash
cd backend
venv\Scripts\activate  # On Windows
python manage.py runserver
```

2. **Start Frontend** (Terminal 2):
```bash
cd frontend
npm start
```

3. **Access the Application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - Admin Panel: http://localhost:8000/admin

### Production Deployment

Use Docker Compose for production deployment:

```bash
docker-compose up --build
```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register/` - Register new user
- `POST /api/auth/login/` - User login
- `POST /api/auth/logout/` - User logout
- `GET /api/auth/me/` - Get current user

### Images
- `GET /api/images/` - List user's images
- `POST /api/images/upload/` - Upload new image
- `GET /api/images/{id}/` - Get image details
- `DELETE /api/images/{id}/` - Delete image

### Diagnoses
- `GET /api/diagnoses/` - List diagnoses
- `GET /api/diagnoses/{id}/` - Get diagnosis details
- `POST /api/diagnoses/` - Create diagnosis
- `PATCH /api/diagnoses/{id}/review/` - Review diagnosis (dentists)

### Appointments
- `GET /api/appointments/appointments/` - List appointments
- `POST /api/appointments/appointments/` - Book appointment
- `PATCH /api/appointments/appointments/{id}/` - Update appointment
- `DELETE /api/appointments/appointments/{id}/` - Cancel appointment

For complete API documentation, see `/docs/API_REFERENCE.md`

### 📅 Appointment System Documentation

The appointment system is fully documented with comprehensive guides:

- **[APPOINTMENT_COMPLETE_SUMMARY.md](APPOINTMENT_COMPLETE_SUMMARY.md)** - Start here! Complete overview and quick reference
- **[APPOINTMENT_DOCUMENTATION_INDEX.md](APPOINTMENT_DOCUMENTATION_INDEX.md)** - Navigation guide for all appointment docs
- **[APPOINTMENT_QUICK_REFERENCE.md](APPOINTMENT_QUICK_REFERENCE.md)** - Developer quick reference (field names, patterns, APIs)
- **[APPOINTMENT_SYSTEM_VERIFICATION.md](APPOINTMENT_SYSTEM_VERIFICATION.md)** - Testing and verification guide
- **[APPOINTMENT_FLOW_DIAGRAM.md](APPOINTMENT_FLOW_DIAGRAM.md)** - Visual architecture and data flow diagrams

**Quick Start:** Read [APPOINTMENT_COMPLETE_SUMMARY.md](APPOINTMENT_COMPLETE_SUMMARY.md) for a complete overview of the appointment system.

## 👥 User Roles

### Patient
- Upload and view dental images
- View AI diagnoses and recommendations
- Book appointments
- Message dentists
- Manage medical history

### Dentist
- Review AI-generated diagnoses
- Approve or reject diagnoses with notes
- Manage patient records
- Handle appointments
- View analytics and reports

### Admin
- Full system access
- User management
- System configuration
- Analytics and reporting

## 🧪 Testing

### Backend Tests
```bash
cd backend
python manage.py test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📁 Project Structure

```
Main FYP/
├── backend/              # Django backend
│   ├── apps/            # Django applications
│   │   ├── authentication/
│   │   ├── images/
│   │   ├── diagnoses/
│   │   ├── appointments/
│   │   └── users/
│   ├── bite_ai/         # Main project settings
│   ├── media/           # Uploaded files
│   └── requirements.txt
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── store/       # State management
│   │   └── utils/       # Utility functions
│   └── package.json
├── ml-service/          # ML inference service
│   ├── models/          # Trained models
│   ├── services/        # ML services
│   └── requirements.txt
├── infrastructure/      # Docker & deployment
│   ├── docker/
│   └── monitoring/
└── docs/               # Documentation
    ├── API_REFERENCE.md
    └── FYP_DOCUMENTATION.md
```

## 🔐 Security

- JWT-based authentication
- Password hashing with Django's built-in system
- CORS configuration for API security
- Input validation and sanitization
- File upload restrictions
- Rate limiting on API endpoints

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👨‍💻 Development Team

Final Year Project - Dental AI Analysis System

## 📞 Support

For support and questions, please contact the development team or open an issue on GitHub.

## 🔄 Version History

- **v1.0.0** - Initial release with core features
  - Patient image upload and AI analysis
  - Dentist verification system
  - Appointment management
  - Messaging system
  - Analytics dashboard

## 🎯 Future Enhancements

- [ ] Real-time notifications
- [ ] Video consultation integration
- [ ] Multi-language support
- [ ] Mobile app (React Native)
- [ ] Advanced AI models
- [ ] Treatment planning features
- [ ] Insurance integration
- [ ] Telemedicine capabilities

---

**Built with ❤️ for better dental healthcare**
