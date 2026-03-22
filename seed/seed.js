require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Vitals = require('../models/Vitals');
const Ward = require('../models/Ward');
const Report = require('../models/Report');
const MedicalHistory = require('../models/MedicalHistory');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medicore_hms';

const seedDoctors = [
  { name: 'Dr. Sarah Mitchell', initials: 'SM', specialization: 'Cardiology', rating: 4.9, available: true, totalPatients: 24, availableSlots: ['9:00 AM', '11:00 AM', '2:00 PM'], experience: 12, email: 'sarah.mitchell@medicore.com', phone: '+1-555-0101' },
  { name: 'Dr. James Patel', initials: 'JP', specialization: 'Neurology', rating: 4.7, available: false, totalPatients: 18, availableSlots: ['10:00 AM', '4:00 PM'], experience: 9, email: 'james.patel@medicore.com', phone: '+1-555-0102' },
  { name: 'Dr. Emma Wilson', initials: 'EW', specialization: 'Pediatrics', rating: 4.8, available: true, totalPatients: 31, availableSlots: ['8:00 AM', '10:00 AM', '1:00 PM'], experience: 15, email: 'emma.wilson@medicore.com', phone: '+1-555-0103' },
  { name: 'Dr. Robert Chen', initials: 'RC', specialization: 'Orthopedics', rating: 4.6, available: true, totalPatients: 15, availableSlots: ['11:00 AM', '3:00 PM'], experience: 8, email: 'robert.chen@medicore.com', phone: '+1-555-0104' },
  { name: 'Dr. Aisha Kumar', initials: 'AK', specialization: 'Dermatology', rating: 4.9, available: false, totalPatients: 28, availableSlots: ['9:00 AM', '12:00 PM'], experience: 11, email: 'aisha.kumar@medicore.com', phone: '+1-555-0105' },
  { name: 'Dr. Marcus Lee', initials: 'ML', specialization: 'Oncology', rating: 4.8, available: true, totalPatients: 12, availableSlots: ['10:00 AM', '2:00 PM', '5:00 PM'], experience: 18, email: 'marcus.lee@medicore.com', phone: '+1-555-0106' },
];

const seedWards = [
  { name: 'ICU', type: 'icu', totalBeds: 20, occupiedBeds: 14, cleanliness: 'Good', color: '#ef4444' },
  { name: 'General Ward A', type: 'general', totalBeds: 40, occupiedBeds: 28, cleanliness: 'Good', color: '#10b981' },
  { name: 'General Ward B', type: 'general', totalBeds: 40, occupiedBeds: 36, cleanliness: 'Moderate', color: '#f59e0b' },
  { name: 'Emergency', type: 'emergency', totalBeds: 15, occupiedBeds: 9, cleanliness: 'Good', color: '#ef4444' },
  { name: 'Pediatrics', type: 'pediatrics', totalBeds: 25, occupiedBeds: 18, cleanliness: 'Good', color: '#2563eb' },
  { name: 'Maternity', type: 'maternity', totalBeds: 20, occupiedBeds: 12, cleanliness: 'Moderate', color: '#8b5cf6' },
];

const extraPatients = [
  { name: 'Maria Garcia', email: 'maria.garcia@example.com', patientId: 'P-4822' },
  { name: 'Tom Brown', email: 'tom.brown@example.com', patientId: 'P-4823' },
  { name: 'Lisa Wang', email: 'lisa.wang@example.com', patientId: 'P-4824' },
  { name: 'David Kim', email: 'david.kim@example.com', patientId: 'P-4825' },
  { name: 'Sarah Connor', email: 'sarah.connor@example.com', patientId: 'P-4826' },
  { name: 'Alex Johnson', email: 'alex.johnson@example.com', patientId: 'P-4827' },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB:', MONGODB_URI);

    // Clear all collections
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Doctor.deleteMany({}),
      Patient.deleteMany({}),
      Appointment.deleteMany({}),
      Vitals.deleteMany({}),
      Ward.deleteMany({}),
      Report.deleteMany({}),
      MedicalHistory.deleteMany({}),
    ]);
    console.log('✅ Collections cleared.');

    // ── 1. Create Doctors ─────────────────────────────────────────
    console.log('👨‍⚕️  Seeding doctors...');
    const doctors = await Doctor.insertMany(seedDoctors);
    const doctorMap = {};
    doctors.forEach(d => { doctorMap[d.name] = d; });
    console.log(`✅ ${doctors.length} doctors created.`);

    // ── 2. Create Wards ───────────────────────────────────────────
    console.log('🏥  Seeding wards...');
    const wards = await Ward.insertMany(seedWards);
    console.log(`✅ ${wards.length} wards created.`);

    // ── 3. Create Admin User ──────────────────────────────────────
    console.log('👤  Seeding users...');
    const adminUser = await User.create({
      name: 'Dr. Admin',
      email: 'admin@medicore.com',
      password: 'admin123',
      role: 'admin',
      patientId: null,
    });

    // ── 4. Create Main Patient User (P-4821) ──────────────────────
    const patientUser = await User.create({
      name: 'John Patient',
      email: 'patient@medicore.com',
      password: 'patient123',
      role: 'patient',
      patientId: 'P-4821',
    });

    // ── 5. Create Extra Patient Users ────────────────────────────
    const extraUserDocs = [];
    for (const ep of extraPatients) {
      const u = await User.create({ name: ep.name, email: ep.email, password: 'patient123', role: 'patient', patientId: ep.patientId });
      extraUserDocs.push({ user: u, ...ep });
    }
    console.log(`✅ ${2 + extraPatients.length} users created.`);

    // ── 6. Create Patient Profiles ────────────────────────────────
    console.log('🧑‍⚕️  Seeding patient profiles...');
    const mainPatient = await Patient.create({
      userId: patientUser._id,
      patientId: 'P-4821',
      name: 'John Patient',
      dateOfBirth: new Date('1990-05-15'),
      bloodGroup: 'O+',
      allergies: ['Penicillin', 'Dust'],
      emergencyContact: { name: 'Jane Patient', phone: '+1-555-9999', relation: 'Spouse' },
      address: '123 Main St, Springfield',
      phone: '+1-555-4821',
      insurance: { provider: 'BlueCross Health', policyNumber: 'BC-98765' },
      assignedDoctor: doctorMap['Dr. Sarah Mitchell']._id,
    });

    for (const ep of extraUserDocs) {
      await Patient.create({
        userId: ep.user._id,
        patientId: ep.patientId,
        name: ep.name,
        phone: '+1-555-0000',
        bloodGroup: ['A+', 'B+', 'O-', 'AB+'][Math.floor(Math.random() * 4)],
      });
    }
    console.log(`✅ ${1 + extraPatients.length} patient profiles created.`);

    // ── 7. Create Appointments ────────────────────────────────────
    console.log('📅  Seeding appointments...');
    const baseDate = new Date('2026-03-18');
    const apptData = [
      { patientId: 'P-4827', patientName: 'Alex Johnson', doctorName: 'Dr. Sarah Mitchell', daysOffset: 0, time: '10:00 AM', status: 'pending' },
      { patientId: 'P-4822', patientName: 'Maria Garcia', doctorName: 'Dr. Emma Wilson', daysOffset: 0, time: '11:30 AM', status: 'confirmed' },
      { patientId: 'P-4823', patientName: 'Tom Brown', doctorName: 'Dr. Robert Chen', daysOffset: 0, time: '2:00 PM', status: 'pending' },
      { patientId: 'P-4824', patientName: 'Lisa Wang', doctorName: 'Dr. Marcus Lee', daysOffset: 1, time: '9:00 AM', status: 'confirmed' },
      { patientId: 'P-4825', patientName: 'David Kim', doctorName: 'Dr. James Patel', daysOffset: 1, time: '3:30 PM', status: 'cancelled' },
      { patientId: 'P-4826', patientName: 'Sarah Connor', doctorName: 'Dr. Aisha Kumar', daysOffset: 2, time: '11:00 AM', status: 'pending' },
      { patientId: 'P-4821', patientName: 'John Patient', doctorName: 'Dr. Sarah Mitchell', daysOffset: 5, time: '9:00 AM', status: 'confirmed' },
    ];

    const appointments = [];
    for (const a of apptData) {
      const doc = doctorMap[a.doctorName];
      if (!doc) continue;
      const apptDate = new Date(baseDate);
      apptDate.setDate(apptDate.getDate() + a.daysOffset);
      const appt = await Appointment.create({
        patientId: a.patientId,
        patientName: a.patientName,
        doctorId: doc._id,
        doctorName: doc.name,
        date: apptDate,
        timeSlot: a.time,
        type: doc.specialization,
        status: a.status,
        createdBy: adminUser._id,
      });
      appointments.push(appt);
    }
    console.log(`✅ ${appointments.length} appointments created.`);

    // ── 8. Create Vitals History (50 readings, last 24h) ─────────
    console.log('💓  Seeding vitals history...');
    const vitalsRecords = [];
    let hr = 72, spo2 = 98, temp = 36.8;
    const now = Date.now();
    for (let i = 50; i >= 0; i--) {
      hr = Math.round(Math.max(60, Math.min(100, hr + (Math.random() - 0.5) * 4)));
      spo2 = +Math.max(95, Math.min(100, spo2 + (Math.random() - 0.5) * 0.5)).toFixed(1);
      temp = +Math.max(36.2, Math.min(37.4, temp + (Math.random() - 0.5) * 0.1)).toFixed(1);
      vitalsRecords.push({
        patientId: 'P-4821',
        hr,
        spo2,
        temp,
        source: 'simulation',
        alerts: [],
        timestamp: new Date(now - i * 60 * 1000 * 28),
      });
    }
    await Vitals.insertMany(vitalsRecords);
    console.log(`✅ ${vitalsRecords.length} vitals readings created.`);

    // ── 9. Create Medical History ─────────────────────────────────
    console.log('📋  Seeding medical history...');
    const historyData = [
      {
        patientId: 'P-4821',
        date: new Date('2026-03-10'),
        diagnosis: 'Hypertension Follow-up',
        doctorId: doctorMap['Dr. Sarah Mitchell']._id,
        doctorName: 'Dr. Sarah Mitchell',
        prescription: 'Amlodipine 5mg daily',
        notes: 'Blood pressure improved. Continue current medication.',
        severity: 'mild',
      },
      {
        patientId: 'P-4821',
        date: new Date('2026-02-05'),
        diagnosis: 'Seasonal Influenza',
        doctorId: doctorMap['Dr. Emma Wilson']._id,
        doctorName: 'Dr. Emma Wilson',
        prescription: 'Oseltamivir 75mg + Paracetamol 500mg',
        notes: 'Rest and adequate hydration advised. Follow up in 1 week.',
        severity: 'moderate',
      },
      {
        patientId: 'P-4821',
        date: new Date('2025-12-18'),
        diagnosis: 'Lower Back Pain',
        doctorId: doctorMap['Dr. Robert Chen']._id,
        doctorName: 'Dr. Robert Chen',
        prescription: 'Ibuprofen 400mg + Physiotherapy',
        notes: '8 physiotherapy sessions recommended. Avoid heavy lifting.',
        severity: 'moderate',
      },
    ];
    const historyDocs = await MedicalHistory.insertMany(historyData);
    console.log(`✅ ${historyDocs.length} medical history records created.`);

    // ── 10. Create Reports ────────────────────────────────────────
    console.log('📄  Seeding reports...');
    const reportsData = [
      { patientId: 'P-4821', name: 'Complete Blood Count', type: 'Lab Report', doctorName: 'Dr. Sarah Mitchell', date: new Date('2026-03-10'), status: 'ready' },
      { patientId: 'P-4821', name: 'ECG Report', type: 'Cardiac', doctorName: 'Dr. Sarah Mitchell', date: new Date('2026-02-28'), status: 'ready' },
      { patientId: 'P-4821', name: 'Chest X-Ray', type: 'Radiology', doctorName: 'Dr. James Patel', date: new Date('2026-02-15'), status: 'ready' },
      { patientId: 'P-4821', name: 'MRI Brain Scan', type: 'Radiology', doctorName: 'Dr. James Patel', date: new Date('2026-01-20'), status: 'ready' },
    ];
    const reportDocs = await Report.insertMany(reportsData);
    console.log(`✅ ${reportDocs.length} reports created.`);

    // ── Summary ───────────────────────────────────────────────────
    console.log('\n════════════════════════════════════════');
    console.log('  ✅  MediCore HMS Seed Complete!');
    console.log('════════════════════════════════════════');
    console.log(`  👤 Admin:   admin@medicore.com / admin123`);
    console.log(`  🧑 Patient: patient@medicore.com / patient123`);
    console.log(`  👨‍⚕️ Doctors:  ${doctors.length}`);
    console.log(`  🏥 Wards:   ${wards.length}`);
    console.log(`  📅 Appts:   ${appointments.length}`);
    console.log(`  💓 Vitals:  ${vitalsRecords.length}`);
    console.log(`  📋 History: ${historyDocs.length}`);
    console.log(`  📄 Reports: ${reportDocs.length}`);
    console.log('════════════════════════════════════════\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
