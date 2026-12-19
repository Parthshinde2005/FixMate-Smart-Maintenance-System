const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Activity = require('../models/Activity');
const Counter = require('../models/Counter');
const { connectDB, disconnectDB } = require('../config/db');
const { ROLES, ACTIVITY_ACTIONS } = require('../utils/constants');

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

async function seedDatabase() {
  if (
    process.env.NODE_ENV === 'production' &&
    !process.argv.includes('--force')
  ) {
    console.error(
      '[Seed] Refusing to seed in production environment. Pass --force only if intentional.'
    );
    process.exit(1);
  }

  await connectDB();

  console.log('[Seed] Clearing existing demo collections...');
  await Promise.all([
    Activity.deleteMany({}),
    Complaint.deleteMany({}),
    User.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@1234';
  const techPassword = process.env.SEED_TECH_PASSWORD || 'Tech@1234';
  const userPassword = process.env.SEED_USER_PASSWORD || 'Resident@1234';

  const [admin, techElectric, techPlumbing, techNetwork, userAarav, userPriya, userRohan] =
    await Promise.all([
      User.create({
        name: 'Ananya Sharma',
        email: 'admin@fixmate.local',
        password: adminPassword,
        role: ROLES.ADMIN,
        phone: '+91 98765 00001',
        unit: 'Facility Management Office',
        isActive: true,
      }),
      User.create({
        name: 'Vikram Patel',
        email: 'vikram.tech@fixmate.local',
        password: techPassword,
        role: ROLES.TECHNICIAN,
        specialization: 'Electrical & Appliances',
        phone: '+91 98765 00011',
        isActive: true,
      }),
      User.create({
        name: 'Suresh Kumar',
        email: 'suresh.tech@fixmate.local',
        password: techPassword,
        role: ROLES.TECHNICIAN,
        specialization: 'Plumbing & Water Systems',
        phone: '+91 98765 00012',
        isActive: true,
      }),
      User.create({
        name: 'Meera Nair',
        email: 'meera.tech@fixmate.local',
        password: techPassword,
        role: ROLES.TECHNICIAN,
        specialization: 'Internet, Security & General',
        phone: '+91 98765 00013',
        isActive: true,
      }),
      User.create({
        name: 'Aarav Verma',
        email: 'resident@fixmate.local',
        password: userPassword,
        role: ROLES.USER,
        phone: '+91 98765 10001',
        unit: 'Block A - Room 204',
        isActive: true,
      }),
      User.create({
        name: 'Priya Iyer',
        email: 'priya@fixmate.local',
        password: userPassword,
        role: ROLES.USER,
        phone: '+91 98765 10002',
        unit: 'Block B - Room 108',
        isActive: true,
      }),
      User.create({
        name: 'Rohan Mehta',
        email: 'rohan@fixmate.local',
        password: userPassword,
        role: ROLES.USER,
        phone: '+91 98765 10003',
        unit: 'Block C - Room 315',
        isActive: true,
      }),
    ]);

  const year = new Date().getFullYear();

  const sampleComplaints = [
    {
      ticketId: `FM-${year}-0001`,
      title: 'Ceiling fan regulator sparking in bedroom',
      description:
        'The ceiling fan speed regulator near the door produces sparks and a burning smell whenever turned to level 3 or higher.',
      category: 'Electrical',
      priority: 'Urgent',
      status: 'In Progress',
      location: 'Block A - Room 204',
      createdBy: userAarav._id,
      assignedTo: techElectric._id,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      ticketId: `FM-${year}-0002`,
      title: 'Persistent leakage under washbasin pipe',
      description:
        'Water slowly drips from the P-trap connector beneath the bathroom sink and leaves standing water on the floor every morning.',
      category: 'Plumbing',
      priority: 'High',
      status: 'Assigned',
      location: 'Block B - Room 108',
      createdBy: userPriya._id,
      assignedTo: techPlumbing._id,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(2),
    },
    {
      ticketId: `FM-${year}-0003`,
      title: 'Wi-Fi router disconnects every 15 minutes',
      description:
        'The corridor access point drops connections repeatedly during evening hours, affecting online classes and video meetings.',
      category: 'Internet / Wi-Fi',
      priority: 'High',
      status: 'Pending',
      location: 'Block C - 3rd Floor Corridor',
      createdBy: userRohan._id,
      assignedTo: null,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      ticketId: `FM-${year}-0004`,
      title: 'Broken wardrobe hinge on left door',
      description:
        'The upper metal hinge on the wooden wardrobe came loose and the door tilts forward when opened.',
      category: 'Furniture',
      priority: 'Low',
      status: 'Resolved',
      location: 'Block A - Room 204',
      createdBy: userAarav._id,
      assignedTo: techNetwork._id,
      resolutionNotes:
        'Replaced the bent hinge bracket with heavy-duty screws and aligned both wardrobe doors.',
      feedbackRating: 5,
      feedbackComment: 'Quick and neat repair, door closes smoothly now!',
      feedbackSubmittedAt: daysAgo(10),
      resolvedAt: daysAgo(11),
      createdAt: daysAgo(13),
      updatedAt: daysAgo(10),
    },
    {
      ticketId: `FM-${year}-0005`,
      title: 'Corridor LED tube flickering near staircase',
      description:
        'The overhead LED tube light outside rooms 201-204 flickers continuously after sunset, reducing visibility near the stairs.',
      category: 'Electrical',
      priority: 'Medium',
      status: 'Resolved',
      location: 'Block A - 2nd Floor Staircase',
      createdBy: userAarav._id,
      assignedTo: techElectric._id,
      resolutionNotes:
        'Replaced faulty LED driver and secured loose neutral wire inside the junction box.',
      feedbackRating: 4,
      feedbackComment: 'Fixed within a day, much brighter now.',
      feedbackSubmittedAt: daysAgo(24),
      resolvedAt: daysAgo(25),
      createdAt: daysAgo(26),
      updatedAt: daysAgo(24),
    },
    {
      ticketId: `FM-${year}-0006`,
      title: 'Common washroom drain clogged on 1st floor',
      description:
        'Floor drain empties very slowly after showers and causes water buildup near the doorway.',
      category: 'Plumbing',
      priority: 'High',
      status: 'Resolved',
      location: 'Block B - 1st Floor Common Washroom',
      createdBy: userPriya._id,
      assignedTo: techPlumbing._id,
      resolutionNotes:
        'Cleared obstruction using drain auger and flushed line with hot water. Flow verified normal.',
      feedbackRating: 5,
      feedbackComment: 'Drainage is completely clear now. Thank you!',
      feedbackSubmittedAt: daysAgo(38),
      resolvedAt: daysAgo(39),
      createdAt: daysAgo(41),
      updatedAt: daysAgo(38),
    },
    {
      ticketId: `FM-${year}-0007`,
      title: 'Biometric gate lock not responding at north entry',
      description:
        'The keypad and fingerprint sensor beep once and fail to release the magnetic lock during peak morning hours.',
      category: 'Security',
      priority: 'Urgent',
      status: 'Assigned',
      location: 'Main Campus - North Gate Entry',
      createdBy: userRohan._id,
      assignedTo: techNetwork._id,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(3),
    },
    {
      ticketId: `FM-${year}-0008`,
      title: 'Missed garbage clearance in floor pantry',
      description:
        'The dry and wet waste bins in the Block B pantry have not been emptied since yesterday evening.',
      category: 'Cleaning',
      priority: 'Medium',
      status: 'Pending',
      location: 'Block B - 1st Floor Pantry',
      createdBy: userPriya._id,
      assignedTo: null,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      ticketId: `FM-${year}-0009`,
      title: 'Low water pressure in overhead shower',
      description:
        'Shower pressure has dropped significantly over the last week even during non-peak hours.',
      category: 'Plumbing',
      priority: 'Medium',
      status: 'Resolved',
      location: 'Block C - Room 315',
      createdBy: userRohan._id,
      assignedTo: techPlumbing._id,
      resolutionNotes:
        'Descaled clogged showerhead aerator and adjusted angle valve pressure.',
      feedbackRating: 4,
      feedbackComment: 'Water pressure is noticeably better.',
      feedbackSubmittedAt: daysAgo(62),
      resolvedAt: daysAgo(63),
      createdAt: daysAgo(65),
      updatedAt: daysAgo(62),
    },
    {
      ticketId: `FM-${year}-0010`,
      title: 'Study chair gas lift sinking unexpectedly',
      description:
        'The desk chair height keeps dropping slowly whenever seated.',
      category: 'Furniture',
      priority: 'Low',
      status: 'Cancelled',
      location: 'Block A - Room 204',
      createdBy: userAarav._id,
      assignedTo: null,
      cancelledAt: daysAgo(8),
      createdAt: daysAgo(9),
      updatedAt: daysAgo(8),
    },
    {
      ticketId: `FM-${year}-0011`,
      title: 'Lobby CCTV camera offline indicator blinking',
      description:
        'The status LED on the entrance CCTV dome has been flashing red since last night.',
      category: 'Security',
      priority: 'High',
      status: 'Resolved',
      location: 'Block B - Ground Lobby',
      createdBy: userPriya._id,
      assignedTo: techNetwork._id,
      resolutionNotes:
        'Re-crimped RJ45 PoE connector and rebooted NVR port. Camera feed restored.',
      feedbackRating: 5,
      feedbackComment: 'Resolved promptly.',
      feedbackSubmittedAt: daysAgo(92),
      resolvedAt: daysAgo(93),
      createdAt: daysAgo(95),
      updatedAt: daysAgo(92),
    },
    {
      ticketId: `FM-${year}-0012`,
      title: 'Power socket loose near study desk',
      description:
        'The 3-pin wall outlet near the window does not hold laptop chargers securely and occasionally loses contact.',
      category: 'Electrical',
      priority: 'Medium',
      status: 'Resolved',
      location: 'Block C - Room 315',
      createdBy: userRohan._id,
      assignedTo: techElectric._id,
      resolutionNotes:
        'Installed a new ISI-certified modular socket faceplate and tested earthing continuity.',
      feedbackRating: 5,
      feedbackComment: 'Great workmanship and safety check!',
      feedbackSubmittedAt: daysAgo(120),
      resolvedAt: daysAgo(121),
      createdAt: daysAgo(123),
      updatedAt: daysAgo(120),
    },
  ];

  // Insert complaints using raw collection insert so historical timestamps are preserved
  const inserted = await Complaint.collection.insertMany(sampleComplaints);
  const complaintDocs = await Complaint.find({
    _id: { $in: Object.values(inserted.insertedIds) },
  });

  // Update atomic ticket counter so next created ticket is FM-YYYY-0013
  await Counter.findOneAndUpdate(
    { _id: `complaint_${year}` },
    { $set: { seq: sampleComplaints.length } },
    { upsert: true, new: true }
  );

  // Build activity logs for each seeded complaint
  const activityRecords = [];
  for (const c of complaintDocs) {
    activityRecords.push({
      complaintId: c._id,
      updatedBy: c.createdBy,
      action: ACTIVITY_ACTIONS.COMPLAINT_CREATED,
      oldStatus: null,
      newStatus: 'Pending',
      note: `Complaint submitted with priority ${c.priority}.`,
      createdAt: c.createdAt,
    });

    if (c.assignedTo) {
      activityRecords.push({
        complaintId: c._id,
        updatedBy: admin._id,
        action: ACTIVITY_ACTIONS.TECHNICIAN_ASSIGNED,
        oldStatus: 'Pending',
        newStatus: 'Assigned',
        note: 'Technician assigned for on-site inspection and repair.',
        createdAt: new Date(c.createdAt.getTime() + 2 * 60 * 60 * 1000),
      });
    }

    if (c.status === 'In Progress' || c.status === 'Resolved') {
      activityRecords.push({
        complaintId: c._id,
        updatedBy: c.assignedTo || admin._id,
        action: ACTIVITY_ACTIONS.STATUS_UPDATED,
        oldStatus: 'Assigned',
        newStatus: 'In Progress',
        note: 'Inspection completed and repair work started.',
        createdAt: new Date(c.createdAt.getTime() + 6 * 60 * 60 * 1000),
      });
    }

    if (c.status === 'Resolved') {
      activityRecords.push({
        complaintId: c._id,
        updatedBy: c.assignedTo || admin._id,
        action: ACTIVITY_ACTIONS.STATUS_UPDATED,
        oldStatus: 'In Progress',
        newStatus: 'Resolved',
        note: c.resolutionNotes || 'Issue resolved.',
        createdAt: c.resolvedAt || c.updatedAt,
      });
    }

    if (c.status === 'Cancelled') {
      activityRecords.push({
        complaintId: c._id,
        updatedBy: c.createdBy,
        action: ACTIVITY_ACTIONS.COMPLAINT_CANCELLED,
        oldStatus: 'Pending',
        newStatus: 'Cancelled',
        note: 'No longer required — replaced personally.',
        createdAt: c.cancelledAt || c.updatedAt,
      });
    }

    if (c.feedbackRating) {
      activityRecords.push({
        complaintId: c._id,
        updatedBy: c.createdBy,
        action: ACTIVITY_ACTIONS.FEEDBACK_SUBMITTED,
        oldStatus: 'Resolved',
        newStatus: 'Resolved',
        note: `Rated ${c.feedbackRating}/5 — "${c.feedbackComment}"`,
        createdAt: c.feedbackSubmittedAt || c.updatedAt,
      });
    }
  }

  await Activity.collection.insertMany(activityRecords);

  console.log('[Seed] Done! Seeded:');
  console.log('  - 1 Admin:       admin@fixmate.local');
  console.log('  - 3 Technicians: vikram.tech@fixmate.local, suresh.tech@fixmate.local, meera.tech@fixmate.local');
  console.log('  - 3 Residents:   resident@fixmate.local, priya@fixmate.local, rohan@fixmate.local');
  console.log(`  - ${complaintDocs.length} Complaints & ${activityRecords.length} Activity entries`);
  console.log('  - Note: Check README.md for local-only demo passwords.');

  await disconnectDB();
}

seedDatabase().catch(async (err) => {
  console.error('[Seed Error]', err);
  await disconnectDB();
  process.exit(1);
});
