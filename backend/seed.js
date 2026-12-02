const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const User = require('./models/User');
const Driver = require('./models/Driver');
const Bus = require('./models/Bus');
const Route = require('./models/Route');
const Schedule = require('./models/Schedule');
const Seat = require('./models/Seat');
const Booking = require('./models/Booking');
const Ticket = require('./models/Ticket');
const Payment = require('./models/Payment');
const {
  createSeatsForSchedule,
  syncScheduleAvailableSeats,
  generateUniqueCode,
  generateVerificationCode
} = require('./utils/generators');

dotenv.config();

const formatDateOffset = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Driver.deleteMany({}),
      Bus.deleteMany({}),
      Route.deleteMany({}),
      Schedule.deleteMany({}),
      Seat.deleteMany({}),
      Booking.deleteMany({}),
      Ticket.deleteMany({}),
      Payment.deleteMany({})
    ]);

    const adminUser = await User.create({
      name: 'System Admin',
      email: 'admin@busbooking.com',
      password: 'password123',
      phone: '+1-555-0100',
      role: 'admin'
    });

    const driverUser1 = await User.create({
      name: 'Marcus Vance',
      email: 'driver1@busbooking.com',
      password: 'password123',
      phone: '+1-555-0201',
      role: 'driver'
    });

    const driverUser2 = await User.create({
      name: 'Elena Rostova',
      email: 'driver2@busbooking.com',
      password: 'password123',
      phone: '+1-555-0202',
      role: 'driver'
    });

    const passenger1 = await User.create({
      name: 'Alex Morgan',
      email: 'passenger@busbooking.com',
      password: 'password123',
      phone: '+1-555-0301',
      role: 'passenger'
    });

    const passenger2 = await User.create({
      name: 'Priya Nair',
      email: 'priya@busbooking.com',
      password: 'password123',
      phone: '+1-555-0302',
      role: 'passenger'
    });

    const driver1 = await Driver.create({
      user: driverUser1._id,
      licenseNumber: 'DL-NY-884210',
      licenseExpiry: '2029-08-15',
      experienceYears: 7,
      address: '240 West 42nd St, New York, NY',
      status: 'Available'
    });

    const driver2 = await Driver.create({
      user: driverUser2._id,
      licenseNumber: 'DL-MA-551903',
      licenseExpiry: '2028-11-30',
      experienceYears: 5,
      address: '88 Boylston St, Boston, MA',
      status: 'Available'
    });

    const bus1 = await Bus.create({
      busNumber: 'BB-101',
      busName: 'Metro Express Sleeper',
      busType: 'AC Sleeper',
      totalSeats: 24,
      amenities: ['WiFi', 'AC', 'USB Charging', 'Blanket', 'Reading Light'],
      driver: driver1._id,
      status: 'Active',
      notes: 'Regular inspection completed'
    });

    const bus2 = await Bus.create({
      busNumber: 'BB-202',
      busName: 'Atlantic Luxury Volvo',
      busType: 'Luxury Volvo',
      totalSeats: 32,
      amenities: ['WiFi', 'AC', 'Recliner Seats', 'Water Bottle', 'GPS Tracking'],
      driver: driver2._id,
      status: 'Active',
      notes: 'Highway express coach'
    });

    const bus3 = await Bus.create({
      busNumber: 'BB-303',
      busName: 'CityLine Cruiser',
      busType: 'AC Seater',
      totalSeats: 32,
      amenities: ['AC', 'Charging Port', 'Emergency Exit'],
      driver: driver1._id,
      status: 'Active'
    });

    const bus4 = await Bus.create({
      busNumber: 'BB-404',
      busName: 'Horizon Economy',
      busType: 'Non-AC Seater',
      totalSeats: 28,
      amenities: ['Luggage Rack', 'First Aid Kit'],
      driver: driver2._id,
      status: 'Active'
    });

    driver1.assignedBus = bus1._id;
    driver2.assignedBus = bus2._id;
    await Promise.all([driver1.save(), driver2.save()]);

    const route1 = await Route.create({
      routeName: 'New York to Boston Express',
      source: 'New York',
      destination: 'Boston',
      distanceKm: 346,
      duration: '4h 30m',
      stops: ['New York Port Authority', 'New Haven', 'Providence', 'Boston South Station'],
      baseFare: 45
    });

    const route2 = await Route.create({
      routeName: 'Boston to Washington DC Corridor',
      source: 'Boston',
      destination: 'Washington DC',
      distanceKm: 705,
      duration: '8h 15m',
      stops: ['Boston', 'New York', 'Baltimore', 'Washington Union Station'],
      baseFare: 72
    });

    const route3 = await Route.create({
      routeName: 'New York to Philadelphia Shuttle',
      source: 'New York',
      destination: 'Philadelphia',
      distanceKm: 152,
      duration: '2h 10m',
      stops: ['Manhattan', 'Newark', 'Trenton', 'Philadelphia 30th St'],
      baseFare: 28
    });

    const route4 = await Route.create({
      routeName: 'Chicago to Detroit Rapid',
      source: 'Chicago',
      destination: 'Detroit',
      distanceKm: 455,
      duration: '5h 00m',
      stops: ['Chicago Union', 'Kalamazoo', 'Ann Arbor', 'Detroit'],
      baseFare: 50
    });

    const today = formatDateOffset(0);
    const tomorrow = formatDateOffset(1);
    const dayAfter = formatDateOffset(2);

    const schedulesData = [
      {
        bus: bus1._id,
        route: route1._id,
        driver: driver1._id,
        journeyDate: today,
        departureTime: '09:00',
        arrivalTime: '13:30',
        fare: 48,
        tripStatus: 'Scheduled',
        totalSeats: bus1.totalSeats,
        availableSeats: bus1.totalSeats
      },
      {
        bus: bus2._id,
        route: route1._id,
        driver: driver2._id,
        journeyDate: today,
        departureTime: '15:30',
        arrivalTime: '20:00',
        fare: 55,
        tripStatus: 'Boarding',
        totalSeats: bus2.totalSeats,
        availableSeats: bus2.totalSeats
      },
      {
        bus: bus3._id,
        route: route1._id,
        driver: driver1._id,
        journeyDate: tomorrow,
        departureTime: '08:00',
        arrivalTime: '12:30',
        fare: 45,
        tripStatus: 'Scheduled',
        totalSeats: bus3.totalSeats,
        availableSeats: bus3.totalSeats
      },
      {
        bus: bus2._id,
        route: route2._id,
        driver: driver2._id,
        journeyDate: tomorrow,
        departureTime: '21:00',
        arrivalTime: '05:15',
        fare: 75,
        tripStatus: 'Scheduled',
        totalSeats: bus2.totalSeats,
        availableSeats: bus2.totalSeats
      },
      {
        bus: bus4._id,
        route: route3._id,
        driver: driver2._id,
        journeyDate: today,
        departureTime: '11:00',
        arrivalTime: '13:10',
        fare: 28,
        tripStatus: 'Scheduled',
        totalSeats: bus4.totalSeats,
        availableSeats: bus4.totalSeats
      },
      {
        bus: bus1._id,
        route: route4._id,
        driver: driver1._id,
        journeyDate: dayAfter,
        departureTime: '10:00',
        arrivalTime: '15:00',
        fare: 52,
        tripStatus: 'Scheduled',
        totalSeats: bus1.totalSeats,
        availableSeats: bus1.totalSeats
      }
    ];

    const createdSchedules = await Schedule.insertMany(schedulesData);
    const busMap = new Map([
      [bus1._id.toString(), bus1],
      [bus2._id.toString(), bus2],
      [bus3._id.toString(), bus3],
      [bus4._id.toString(), bus4]
    ]);

    for (const sched of createdSchedules) {
      await createSeatsForSchedule(sched._id, busMap.get(sched.bus.toString()));
    }

    // Create 1 confirmed sample booking on schedule 0 for passenger1
    const sampleSchedule = createdSchedules[0];
    const sampleSeats = ['A1', 'A2'];
    const sampleBookingId = new mongoose.Types.ObjectId();

    await Seat.updateMany(
      { schedule: sampleSchedule._id, seatNumber: { $in: sampleSeats } },
      { $set: { status: 'Booked', bookedBy: passenger1._id, booking: sampleBookingId } }
    );
    await syncScheduleAvailableSeats(sampleSchedule._id);

    const sampleBooking = await Booking.create({
      _id: sampleBookingId,
      bookingId: generateUniqueCode('BB'),
      user: passenger1._id,
      schedule: sampleSchedule._id,
      bus: bus1._id,
      route: route1._id,
      seatNumbers: sampleSeats,
      passengers: [
        { name: 'Alex Morgan', age: 29, gender: 'Male', seatNumber: 'A1' },
        { name: 'Jordan Lee', age: 27, gender: 'Female', seatNumber: 'A2' }
      ],
      contactName: passenger1.name,
      contactEmail: passenger1.email,
      contactPhone: passenger1.phone,
      journeyDate: sampleSchedule.journeyDate,
      totalAmount: sampleSchedule.fare * sampleSeats.length,
      bookingStatus: 'Confirmed',
      paymentStatus: 'Paid'
    });

    await Payment.create({
      transactionId: generateUniqueCode('TXN'),
      booking: sampleBooking._id,
      user: passenger1._id,
      amount: sampleBooking.totalAmount,
      currency: 'USD',
      paymentMethod: 'Card',
      gateway: 'SandboxPay',
      cardLast4: '4242',
      cardBrand: 'Visa',
      status: 'Success',
      gatewayMessage: 'Seeded SandboxPay transaction',
      paidAt: new Date()
    });

    await Ticket.create({
      ticketNumber: generateUniqueCode('TKT'),
      booking: sampleBooking._id,
      bookingId: sampleBooking.bookingId,
      user: passenger1._id,
      schedule: sampleSchedule._id,
      passengerName: 'Alex Morgan',
      seatNumbers: sampleSeats,
      source: route1.source,
      destination: route1.destination,
      journeyDate: sampleSchedule.journeyDate,
      departureTime: sampleSchedule.departureTime,
      arrivalTime: sampleSchedule.arrivalTime,
      busNumber: bus1.busNumber,
      busName: bus1.busName,
      totalFare: sampleBooking.totalAmount,
      status: 'Valid',
      verificationCode: generateVerificationCode(),
      issuedAt: new Date()
    });

    console.log('Seed completed successfully!');
    console.log('Demo Accounts (password for all: password123):');
    console.log(`  Admin:     ${adminUser.email}`);
    console.log(`  Driver 1:  ${driverUser1.email}`);
    console.log(`  Driver 2:  ${driverUser2.email}`);
    console.log(`  Passenger: ${passenger1.email}`);
    console.log(`  Passenger: ${passenger2.email}`);
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();

