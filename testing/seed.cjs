const path = require('path');
const backendDir = path.resolve(__dirname, '../Entaneer-back-master');
require(path.join(backendDir, 'node_modules/dotenv')).config({
  path: path.join(backendDir, '.env'),
});
const { PrismaClient } = require(path.join(backendDir, 'node_modules/@prisma/client'));

const prisma = new PrismaClient();

function bangkokDateAt(daysOffset, hour) {
  const now = new Date();
  const bkkNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const y = bkkNow.getUTCFullYear();
  const m = bkkNow.getUTCMonth();
  const d = bkkNow.getUTCDate() + daysOffset;
  return new Date(Date.UTC(y, m, d, hour - 7, 0, 0, 0));
}

async function main() {
  console.log('Resetting test database (synthetic data only)...');

  await prisma.sessionHistory.deleteMany();
  await prisma.session.deleteMany();
  await prisma.case.deleteMany();
  await prisma.problemTag.deleteMany();
  await prisma.room.deleteMany();
  await prisma.registrationCode.deleteMany();
  await prisma.client.deleteMany();
  await prisma.counselor.deleteMany();
  await prisma.user.deleteMany();

  // 1. Counselors
  const counselor1 = await prisma.user.create({
    data: {
      cmuAccount: 'counselor1@cmu.test',
      firstName: 'สมหญิง',
      lastName: 'ให้คำปรึกษา',
      phoneNum: '0800000001',
      roleName: 'counselor',
      gender: 'Female',
      isConsentAccepted: true,
      consentAcceptedAt: new Date(),
      counselorProfile: {
        create: { counselorNumber: 'C-001' },
      },
    },
  });

  const counselor2 = await prisma.user.create({
    data: {
      cmuAccount: 'counselor2@cmu.test',
      firstName: 'สมศักดิ์',
      lastName: 'ดูแลใจ',
      phoneNum: '0800000002',
      roleName: 'counselor',
      gender: 'Male',
      isConsentAccepted: true,
      consentAcceptedAt: new Date(),
      counselorProfile: {
        create: { counselorNumber: 'C-002' },
      },
    },
  });

  // 2. Clients (4 states for testing)
  const clientConfirmed = await prisma.user.create({
    data: {
      cmuAccount: 'client.confirmed@cmu.test',
      firstName: 'นักศึกษา',
      lastName: 'พร้อมจอง',
      phoneNum: '0811111111',
      roleName: 'client',
      gender: 'Male',
      isConsentAccepted: true,
      consentAcceptedAt: new Date(),
      clientProfile: {
        create: {
          clientId: '660610001',
          major: 'วิศวกรรมคอมพิวเตอร์',
          department: 'คณะวิศวกรรมศาสตร์',
        },
      },
    },
  });

  const clientBooked = await prisma.user.create({
    data: {
      cmuAccount: 'client.booked@cmu.test',
      firstName: 'นักศึกษา',
      lastName: 'มีนัดแล้ว',
      phoneNum: '0822222222',
      roleName: 'client',
      gender: 'Female',
      isConsentAccepted: true,
      consentAcceptedAt: new Date(),
      clientProfile: {
        create: {
          clientId: '660610002',
          major: 'วิศวกรรมไฟฟ้า',
          department: 'คณะวิศวกรรมศาสตร์',
        },
      },
    },
  });

  const clientWaiting = await prisma.user.create({
    data: {
      cmuAccount: 'client.waiting@cmu.test',
      firstName: 'นักศึกษา',
      lastName: 'รอยืนยัน',
      phoneNum: '0833333333',
      roleName: 'client',
      gender: 'Male',
      isConsentAccepted: true,
      consentAcceptedAt: new Date(),
      clientProfile: {
        create: {
          clientId: '660610003',
          major: 'วิศวกรรมโยธา',
          department: 'คณะวิศวกรรมศาสตร์',
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      cmuAccount: 'client.new@cmu.test',
      firstName: 'นักศึกษา',
      lastName: 'เข้าครั้งแรก',
      roleName: 'client',
      gender: 'Female',
      isConsentAccepted: false,
      clientProfile: {
        create: {
          clientId: '660610004',
          major: 'วิศวกรรมเครื่องกล',
          department: 'คณะวิศวกรรมศาสตร์',
        },
      },
    },
  });

  // 3. Rooms
  const room1 = await prisma.room.create({
    data: {
      roomName: 'ห้อง 1 (พี่สมหญิง)',
      counselorId: counselor1.userId,
      isActive: true,
    },
  });

  const room2 = await prisma.room.create({
    data: {
      roomName: 'ห้อง 2 (พี่สมศักดิ์)',
      counselorId: counselor2.userId,
      isActive: true,
    },
  });

  // 4. Registration Codes
  await prisma.registrationCode.createMany({
    data: [
      { code: 'TK-TEST01', isUsed: false, createdBy: counselor1.cmuAccount },
      { code: 'TK-TEST02', isUsed: false, createdBy: counselor1.cmuAccount },
      {
        code: 'TK-USED01',
        isUsed: true,
        createdBy: counselor1.cmuAccount,
        usedAt: new Date(),
      },
    ],
  });

  // 5. Problem Tags
  const tagStress = await prisma.problemTag.create({
    data: { label: 'ความเครียดการเรียน', isActive: true },
  });
  const tagAnxiety = await prisma.problemTag.create({
    data: { label: 'ความวิตกกังวล', isActive: true },
  });
  await prisma.problemTag.createMany({
    data: [
      { label: 'ความสัมพันธ์', isActive: true },
      { label: 'การปรับตัว', isActive: true },
    ],
  });

  // 6. Cases
  await prisma.case.create({
    data: {
      clientId: '660610001',
      status: 'confirmed',
      queueToken: '690001',
      priority: 'medium',
      counselorId: counselor1.userId,
      confirmedAt: new Date(),
    },
  });

  const bookedCase = await prisma.case.create({
    data: {
      clientId: '660610002',
      status: 'confirmed',
      queueToken: '690002',
      priority: 'high',
      counselorId: counselor1.userId,
      confirmedAt: new Date(),
    },
  });

  await prisma.case.create({
    data: {
      clientId: '660610003',
      status: 'waiting_confirmation',
      priority: 'high',
      waitingEnteredAt: new Date(),
    },
  });

  // 7. Sessions
  const makeSlot = (daysOffset, hour, roomId, counselorId, status = 'available') => {
    const start = bangkokDateAt(daysOffset, hour);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    return { timeStart: start, timeEnd: end, roomId, counselorId, status };
  };

  await prisma.session.createMany({
    data: [
      makeSlot(1, 10, room1.roomId, counselor1.userId, 'available'),
      makeSlot(1, 11, room1.roomId, counselor1.userId, 'available'),
      makeSlot(1, 14, room1.roomId, counselor1.userId, 'available'),
      makeSlot(3, 10, room1.roomId, counselor1.userId, 'available'),
      makeSlot(1, 10, room2.roomId, counselor2.userId, 'available'),
      makeSlot(1, 13, room1.roomId, counselor1.userId, 'closed'),
      makeSlot(-2, 9, room1.roomId, counselor1.userId, 'available'),
    ],
  });

  const soonStart = new Date(Date.now() + 6 * 60 * 60 * 1000);
  soonStart.setMinutes(0, 0, 0);
  const soonEnd = new Date(soonStart.getTime() + 60 * 60 * 1000);

  const bookedSession = await prisma.session.create({
    data: {
      sessionToken: '690002-001',
      sessionName: `${clientBooked.firstName} ${clientBooked.lastName}`,
      timeStart: soonStart,
      timeEnd: soonEnd,
      roomId: room1.roomId,
      counselorId: counselor1.userId,
      caseId: bookedCase.caseId,
      status: 'booked',
      moodScale: 3,
      counselorKeyword: 'ประเมินเบื้องต้น',
      counselorNote: 'รับฟังและวางแผนการจัดการเวลา',
      counselorFollowup: 'ติดตามผลสัปดาห์หน้า',
      problemTags: {
        connect: [{ id: tagStress.id }, { id: tagAnxiety.id }],
      },
    },
  });

  await prisma.sessionHistory.create({
    data: {
      sessionId: bookedSession.sessionId,
      action: 'CLIENT_BOOKED',
      details: JSON.stringify({
        studentId: '660610002',
        phone: '0822222222',
        description: 'กังวลเรื่องสอบปลายภาค',
        roomName: room1.roomName,
      }),
      editedBy: clientBooked.userId,
    },
  });

  const pastStart = bangkokDateAt(-1, 10);
  const pastEnd = new Date(pastStart.getTime() + 60 * 60 * 1000);

  const completedSession = await prisma.session.create({
    data: {
      sessionToken: '690002-002',
      sessionName: `${clientBooked.firstName} ${clientBooked.lastName}`,
      timeStart: pastStart,
      timeEnd: pastEnd,
      roomId: room1.roomId,
      counselorId: counselor1.userId,
      caseId: bookedCase.caseId,
      status: 'completed',
      moodScale: 4,
      counselorKeyword: 'อาการดีขึ้นหลังปรับตารางอ่านหนังสือ',
      counselorNote: 'แนะนำเทคนิค Pomodoro และการพักผ่อน',
      counselorFollowup: 'นัดติดตามผลอีก 1 สัปดาห์',
      problemTags: {
        connect: [{ id: tagStress.id }],
      },
    },
  });

  await prisma.sessionHistory.create({
    data: {
      sessionId: completedSession.sessionId,
      action: 'COUNSELOR_NOTE_UPDATED',
      details: JSON.stringify({
        before: { moodScale: 3 },
        after: {
          moodScale: 4,
          counselorKeyword: 'อาการดีขึ้นหลังปรับตารางอ่านหนังสือ',
          counselorNote: 'แนะนำเทคนิค Pomodoro และการพักผ่อน',
          counselorFollowup: 'นัดติดตามผลอีก 1 สัปดาห์',
          tagIds: [tagStress.id],
          status: 'completed',
        },
      }),
      editedBy: counselor1.userId,
    },
  });

  console.log('Seed completed successfully!');
  console.log({
    counselors: [counselor1.cmuAccount, counselor2.cmuAccount],
    clients: [
      clientConfirmed.cmuAccount,
      clientBooked.cmuAccount,
      clientWaiting.cmuAccount,
      'client.new@cmu.test',
    ],
    rooms: [room1.roomName, room2.roomName],
    registrationCodes: ['TK-TEST01 (unused)', 'TK-TEST02 (unused)', 'TK-USED01 (used)'],
  });
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
