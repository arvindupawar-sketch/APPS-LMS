export enum Role {
  ADMIN = 'Admin',
  TEACHER = 'Teacher',
  PARENT = 'Parent'
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  profilePicture?: string;
  dob?: string; // YYYY-MM-DD
}

export interface Student {
  id: string;
  uin: string;
  name: string;
  fatherName: string;
  parentId: string;
  batchIds: string[];
  profilePicture: string;
  whatsappNumber: string;
  birthday: string;
  academicYear: string;
}

export interface Teacher extends User {
  subject: string;
  assignedBatchIds: string[];
  contactNumber: string;
  dob: string;
}

export interface Parent extends User {
  childId: string;
}

export interface Batch {
  id: string;
  name: string;
  grade: string;
  subject: string;
  academicYear: string;
}

export interface Fee {
  studentId: string;
  total: number;
  paid: number;
  balance: number;
}

export interface Payment {
  id: string;
  studentId: string;
  amount: number;
  date: string; // YYYY-MM-DD
}


export interface Attendance {
  studentId: string;
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Absent';
}

// Represents a specific test event (e.g., "Mid-Term Physics Exam")
export interface TestEvent {
  id: string;
  name: string;
  date: string;
  batchId: string;
  totalMarks: number;
}

// Represents a single student's score in a TestEvent
export interface Test {
  id: string;
  testEventId: string;
  studentId: string;
  marksObtained: number;
}


export interface Communication {
    id: string;
    from: string; // userId
    to: string; // userId
    message: string;
    timestamp: string;
}