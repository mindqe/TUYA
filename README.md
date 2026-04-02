# Hostel Booking CRM with Smart Lock Integration

A comprehensive hostel management system built with Next.js 15, Material-UI, Prisma, and MySQL, featuring integrated Tuya smart lock control for automated guest access management.

## Features

### 🏨 Core Hostel Management
- **Guest Registration**: Multi-step wizard for complete guest onboarding
- **Room Management**: Create and manage rooms with bed assignments
- **Booking System**: Complete booking lifecycle with status tracking
- **Bed Assignment**: Individual bed management within rooms

### 🔐 Smart Lock Integration
- **Tuya SDK Integration**: Seamless connection to Tuya smart locks
- **Automatic Code Generation**: Creates temporary access codes for guests
- **Check-in Automation**: Generates lock codes on guest check-in
- **Check-out Automation**: Revokes access codes on guest check-out
- **Real-time Lock Control**: Direct integration with smart door locks

### 📊 Dashboard & Analytics
- **Real-time Statistics**: Room occupancy, guest count, booking status
- **Quick Actions**: Fast check-in/check-out operations
- **Visual Interface**: Modern Material-UI design with responsive layout

## Technology Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **UI Framework**: Material-UI (MUI) v5, Emotion
- **Database**: MySQL with Prisma ORM
- **Smart Locks**: Tuya Cloud API SDK
- **Date Handling**: Day.js with MUI X Date Pickers
- **Forms**: React Hook Form with Yup validation
- **Styling**: Tailwind CSS + MUI components

## Prerequisites

- Node.js 18+ 
- MySQL 8.0+
- Tuya Cloud Developer Account
- Smart lock devices registered in Tuya platform

## Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd hostel-booking-crm
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory:

```env
# Database Configuration
DATABASE_URL="mysql://username:password@localhost:3306/hostel_db"

# Tuya Cloud API Configuration
TUYA_ACCESS_ID="your-tuya-access-id"
TUYA_ACCESS_KEY="your-tuya-access-key"
TUYA_ENDPOINT="https://openapi.tuyacn.com"

# JWT Configuration
JWT_SECRET="your-jwt-secret-here"

# NextAuth Configuration
NEXTAUTH_SECRET="your-nextauth-secret"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Database Setup
```bash
# Generate Prisma client
npm run db:generate

# Push database schema
npm run db:push

# (Optional) Open Prisma Studio to view database
npm run db:studio
```

### 5. Tuya Smart Lock Setup

1. **Create Tuya Developer Account**
   - Register at [Tuya IoT Platform](https://iot.tuya.com/)
   - Create a cloud project

2. **Get API Credentials**
   - Access ID and Access Key from project settings
   - Choose appropriate endpoint (China, US, Europe, etc.)

3. **Register Smart Locks**
   - Add your smart lock devices to Tuya platform
   - Note device IDs for room configuration

4. **Configure Lock Devices**
   - Add device IDs to room management in the application
   - Test lock connectivity

## Usage

### Starting the Application
```bash
npm run dev
```

Visit `http://localhost:3000` to access the application.

### Key Workflows

#### 1. Guest Registration
1. Click "New Guest Registration" on dashboard
2. Complete guest information in step-by-step wizard
3. Select room and dates
4. System automatically creates booking and generates lock code

#### 2. Room Management
1. Navigate to Rooms tab
2. Add new rooms with capacity and pricing
3. Assign smart lock device IDs
4. Manage room status (Available, Occupied, Maintenance, Cleaning)

#### 3. Check-in Process
1. Find confirmed booking
2. Click check-in
3. System generates temporary door lock code
4. Guest receives access for booking period

#### 4. Check-out Process
1. Find checked-in booking
2. Click check-out
3. System revokes door lock access
4. Room status updated to available

## API Endpoints

### Rooms
- `GET /api/rooms` - List all rooms with bed information
- `POST /api/rooms` - Create new room

### Guests
- `GET /api/guests` - List guests with search functionality
- `POST /api/guests` - Create new guest record

### Bookings
- `GET /api/bookings` - List bookings with filtering
- `POST /api/bookings` - Create new booking
- `POST /api/bookings/[id]/check-in` - Process guest check-in
- `POST /api/bookings/[id]/check-out` - Process guest check-out

## Smart Lock Integration

The system integrates with Tuya smart locks through the following workflow:

1. **Check-in**: Automatically generates temporary access code valid for booking period
2. **Access Management**: Codes are time-limited and automatically expire
3. **Check-out**: Immediately revokes all access codes for the booking
4. **Security**: Each guest receives unique, time-limited access

### Lock Code Features
- 6-digit random codes
- Time-based validity (check-in to check-out)
- Automatic revocation on check-out
- Audit trail of all lock operations

## Database Schema

The application uses the following main entities:

- **Users**: System users with role-based access
- **Guests**: Guest information and contact details
- **Rooms**: Room definitions with pricing and capacity
- **Beds**: Individual bed assignments within rooms
- **Bookings**: Reservation records with status tracking
- **LockCodes**: Smart lock access code management

## Development

### Project Structure
```
├── app/                    # Next.js app router
│   ├── api/               # API routes
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx          # Dashboard page
├── components/            # React components
│   ├── GuestRegistrationWizard.tsx
│   └── RoomManagement.tsx
├── lib/                   # Utility libraries
│   ├── prisma.ts         # Prisma client
│   └── tuya-service.ts   # Tuya smart lock service
├── prisma/               # Database schema
│   └── schema.prisma
├── tuyaSDK/              # Tuya SDK integration
└── public/               # Static assets
```

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema to database
- `npm run db:studio` - Open Prisma Studio

## Security Considerations

- All API routes should be protected with authentication
- Environment variables contain sensitive credentials
- Lock codes are automatically time-limited
- Database connections use secure connection strings
- Input validation on all forms and API endpoints

## Troubleshooting

### Common Issues

1. **Tuya Connection Issues**
   - Verify API credentials in environment variables
   - Check device IDs are correct
   - Ensure smart locks are online in Tuya platform

2. **Database Connection**
   - Verify MySQL is running
   - Check DATABASE_URL format
   - Ensure database user has proper permissions

3. **Build Errors**
   - Run `npm install` to ensure all dependencies
   - Check Node.js version compatibility
   - Verify environment variables are set

## Contributing

1. Fork the repository
2. Create feature branch
3. Make your changes
4. Add tests if applicable
5. Submit pull request

## License

This project is licensed under the MIT License.

## Support

For support with:
- **Tuya Integration**: Consult Tuya documentation
- **Database Issues**: Check MySQL and Prisma logs
- **Application Bugs**: Create GitHub issues

---

**Note**: This system requires proper configuration of Tuya smart lock devices and valid API credentials for full functionality.
