import React, { useState } from 'react';
import { User, Role, Teacher, Parent, Student, Fee, Batch, Payment, TestEvent, Test, Attendance } from './types';
import { MOCK_USERS, MOCK_STUDENTS, MOCK_FEES, MOCK_BATCHES, MOCK_PAYMENTS, MOCK_TEST_EVENTS, MOCK_TESTS, MOCK_ATTENDANCE } from './data';
import Login from './pages/Login';
import AdminPortal from './pages/Admin';
import TeacherPortal from './pages/Teacher';
import ParentPortal from './pages/Parent';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | Teacher | Parent | null>(null);

  // Centralized State Management
  const [students, setStudents] = useState<Student[]>(MOCK_STUDENTS);
  const [fees, setFees] = useState<Fee[]>(MOCK_FEES);
  const [users, setUsers] = useState<(User|Teacher|Parent)[]>(MOCK_USERS);
  const [batches, setBatches] = useState<Batch[]>(MOCK_BATCHES);
  const [payments, setPayments] = useState<Payment[]>(MOCK_PAYMENTS);
  const [testEvents, setTestEvents] = useState<TestEvent[]>(MOCK_TEST_EVENTS);
  const [tests, setTests] = useState<Test[]>(MOCK_TESTS);
  const [attendance, setAttendance] = useState<Attendance[]>(MOCK_ATTENDANCE);

  const handleLogin = (user: User | Teacher | Parent) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };
  
  const handleResetData = () => {
    setStudents(JSON.parse(JSON.stringify(MOCK_STUDENTS)));
    setFees(JSON.parse(JSON.stringify(MOCK_FEES)));
    setBatches(JSON.parse(JSON.stringify(MOCK_BATCHES)));
    setPayments(JSON.parse(JSON.stringify(MOCK_PAYMENTS)));
    setTestEvents(JSON.parse(JSON.stringify(MOCK_TEST_EVENTS)));
    setTests(JSON.parse(JSON.stringify(MOCK_TESTS)));
    setAttendance(JSON.parse(JSON.stringify(MOCK_ATTENDANCE)));
    setUsers(JSON.parse(JSON.stringify(MOCK_USERS)));
  };

  if (!currentUser) {
    // Pass the live 'users' state and its setter to the Login component
    return <Login onLogin={handleLogin} users={users} setUsers={setUsers} />;
  }

  const allState = {
    students, setStudents,
    fees, setFees,
    users, setUsers,
    batches, setBatches,
    payments, setPayments,
    testEvents, setTestEvents,
    tests, setTests,
    attendance, setAttendance
  };

  switch (currentUser.role) {
    case Role.ADMIN:
      return <AdminPortal 
                user={currentUser} 
                onLogout={handleLogout} 
                {...allState}
                handleResetData={handleResetData}
             />;
    case Role.TEACHER:
      return <TeacherPortal 
                user={currentUser as Teacher} 
                onLogout={handleLogout} 
                {...allState}
             />;
    case Role.PARENT:
      return <ParentPortal 
                user={currentUser as Parent} 
                onLogout={handleLogout} 
                {...allState}
              />;
    default:
      return <Login onLogin={handleLogin} users={users} setUsers={setUsers} />;
  }
};

export default App;
