import { Role, User, Student, Teacher, Parent, Batch, Fee, Attendance, Test, Communication, Payment, TestEvent } from './types';

export const MOCK_USERS: (User | Teacher | Parent)[] = [
  { id: 'admin1', name: 'Dr. Verma', email: 'admin@appsedu.in', role: Role.ADMIN, dob: '1975-01-01', password: 'Admin789' },
  { id: 'teacher1', name: 'Mr. Sharma', email: 'teacher1@apps.edu', role: Role.TEACHER, subject: 'Physics', assignedBatchIds: ['batch1'], contactNumber: '9876543210', dob: '1985-04-12', password: 'password123' },
  { id: 'teacher2', name: 'Ms. Gupta', email: 'teacher2@apps.edu', role: Role.TEACHER, subject: 'Chemistry', assignedBatchIds: ['batch2'], contactNumber: '9876543211', dob: '1990-09-20', password: 'password123' },
  { id: 'parent1', name: 'Mr. Kumar', email: 'parent1@apps.edu', role: Role.PARENT, childId: 'student1', password: 'password123' },
  { id: 'parent2', name: 'Mrs. Singh', email: 'parent2@apps.edu', role: Role.PARENT, childId: 'student2', password: 'password123' },
  { id: 'parent3', name: 'Mr. Patel', email: 'parent3@apps.edu', role: Role.PARENT, childId: 'student3', password: 'password123' },
  { id: 'parent4', name: 'Mr. Reddy', email: 'parent4@apps.edu', role: Role.PARENT, childId: 'student4', password: 'password123' },
];

export const MOCK_STUDENTS: Student[] = [
  { id: 'student1', uin: 'UIN2024001', name: 'Rohan Kumar', fatherName: 'Mr. Kumar', parentId: 'parent1', batchIds: ['batch1'], profilePicture: 'https://picsum.photos/seed/student1/200', whatsappNumber: '9876543210', birthday: '2008-05-15', academicYear: '2024-2025' },
  { id: 'student2', uin: 'UIN2024002', name: 'Priya Singh', fatherName: 'Mr. Singh', parentId: 'parent2', batchIds: ['batch2'], profilePicture: 'https://picsum.photos/seed/student2/200', whatsappNumber: '9876543211', birthday: '2008-08-22', academicYear: '2024-2025' },
  { id: 'student3', uin: 'UIN2024003', name: 'Anjali Patel', fatherName: 'Mr. Patel', parentId: 'parent3', batchIds: ['batch1'], profilePicture: 'https://picsum.photos/seed/student3/200', whatsappNumber: '9876543212', birthday: '2008-11-30', academicYear: '2024-2025' },
  { id: 'student4', uin: 'UIN2024004', name: 'Amit Reddy', fatherName: 'Mr. Reddy', parentId: 'parent4', batchIds: ['batch2'], profilePicture: 'https://picsum.photos/seed/student4/200', whatsappNumber: '9876543213', birthday: '2008-02-10', academicYear: '2024-2025' },
];

export const MOCK_BATCHES: Batch[] = [
  { id: 'batch1', name: '12th Physics (A)', grade: '12th', subject: 'Physics', academicYear: '2024-2025' },
  { id: 'batch2', name: '12th Chemistry (A)', grade: '12th', subject: 'Chemistry', academicYear: '2024-2025' },
];

export const MOCK_FEES: Fee[] = [
  { studentId: 'student1', total: 50000, paid: 40000, balance: 10000 },
  { studentId: 'student2', total: 50000, paid: 50000, balance: 0 },
  { studentId: 'student3', total: 50000, paid: 25000, balance: 25000 },
  { studentId: 'student4', total: 50000, paid: 50000, balance: 0 },
];

export const MOCK_PAYMENTS: Payment[] = [
    { id: 'pay1', studentId: 'student1', amount: 20000, date: '2023-08-01' },
    { id: 'pay2', studentId: 'student1', amount: 20000, date: '2023-09-05' },
    { id: 'pay3', studentId: 'student2', amount: 50000, date: '2023-08-10' },
    { id: 'pay4', studentId: 'student3', amount: 25000, date: '2023-08-15' },
    { id: 'pay5', studentId: 'student4', amount: 50000, date: '2023-08-02' },
];

export const MOCK_ATTENDANCE: Attendance[] = [
  { studentId: 'student1', date: '2023-10-01', status: 'Present' },
  { studentId: 'student1', date: '2023-10-02', status: 'Present' },
  { studentId: 'student1', date: '2023-10-03', status: 'Absent' },
  { studentId: 'student2', date: '2023-10-01', status: 'Present' },
  { studentId: 'student2', date: '2023-10-02', status: 'Present' },
  { studentId: 'student2', date: '2023-10-03', status: 'Present' },
];

export const MOCK_TEST_EVENTS: TestEvent[] = [
  { id: 'te1', name: 'Unit Test 1', date: '2023-09-15', batchId: 'batch1', totalMarks: 100 },
  { id: 'te2', name: 'Mid-Term Exam', date: '2023-09-30', batchId: 'batch1', totalMarks: 100 },
  { id: 'te3', name: 'Unit Test 1', date: '2023-09-15', batchId: 'batch2', totalMarks: 100 },
  { id: 'te4', name: 'Mid-Term Exam', date: '2023-09-30', batchId: 'batch2', totalMarks: 100 },
];


export const MOCK_TESTS: Test[] = [
    { id: 'test1', testEventId: 'te1', studentId: 'student1', marksObtained: 85 },
    { id: 'test2', testEventId: 'te2', studentId: 'student1', marksObtained: 92 },
    { id: 'test5', testEventId: 'te1', studentId: 'student3', marksObtained: 75 },
    { id: 'test6', testEventId: 'te2', studentId: 'student3', marksObtained: 80 },
    
    { id: 'test3', testEventId: 'te3', studentId: 'student2', marksObtained: 78 },
    { id: 'test4', testEventId: 'te4', studentId: 'student2', marksObtained: 88 },
    { id: 'test7', testEventId: 'te3', studentId: 'student4', marksObtained: 95 },
    { id: 'test8', testEventId: 'te4', studentId: 'student4', marksObtained: 91 },
];

export const MOCK_COMMUNICATIONS: Communication[] = [
    { id: 'comm1', from: 'parent1', to: 'teacher1', message: 'Hi, wanted to check on Rohan\'s progress.', timestamp: '2023-10-02T10:00:00Z'},
    { id: 'comm2', from: 'teacher1', to: 'parent1', message: 'He is doing great! His last test score was excellent.', timestamp: '2023-10-02T10:05:00Z'},
];