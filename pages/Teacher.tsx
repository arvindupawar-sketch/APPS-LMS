import React, { useState, useEffect, useMemo } from 'react';
import { Teacher, Student, Attendance, Test, TestEvent, Batch, Fee, User, Parent, Role } from '../types';
import { Card, Button, Select, Modal, Input } from '../components/UI';
import { DashboardIcon, AttendanceIcon, CommunicationIcon, BirthdayIcon, FeesIcon, ProgressIcon, TestIcon, AddStudentIcon, ProfileIcon, MenuIcon, XIcon } from '../components/Icons';

// Helper to get today's date in YYYY-MM-DD format
const getTodayDateString = () => new Date().toISOString().split('T')[0];
const getTodayMonthDay = () => new Date().toISOString().substring(5, 10);


const TeacherDashboard: React.FC<{ 
    teacher: Teacher; 
    students: Student[];
    tests: Test[]; 
    testEvents: TestEvent[]; 
    batches: Batch[];
    fees: Fee[];
}> = ({ teacher, students, tests, testEvents, batches, fees }) => {
    const studentsInBatch = useMemo(() => students.filter(s => teacher.assignedBatchIds.some(bId => s.batchIds.includes(bId))), [teacher.assignedBatchIds, students]);
    const studentIdsInBatch = useMemo(() => studentsInBatch.map(s => s.id), [studentsInBatch]);
    
    const [isPastTestsModalOpen, setIsPastTestsModalOpen] = useState(false);
    const [isPendingFeesModalOpen, setIsPendingFeesModalOpen] = useState(false);
    const [isBirthdayModalOpen, setIsBirthdayModalOpen] = useState(false);

    const pendingFeesStudents = useMemo(() => {
        return fees
            .filter(f => studentIdsInBatch.includes(f.studentId) && f.balance > 0)
            .map(fee => {
                const student = students.find(s => s.id === fee.studentId);
                return {
                    studentId: fee.studentId,
                    studentName: student?.name || 'Unknown Student',
                    balance: fee.balance,
                };
            });
    }, [studentIdsInBatch, fees, students]);
    
    const birthdayStudents = useMemo(() => {
        const currentMonth = new Date().getMonth();
        return studentsInBatch
            .filter(s => new Date(s.birthday).getMonth() === currentMonth)
            .sort((a, b) => new Date(a.birthday).getDate() - new Date(b.birthday).getDate());
    }, [studentsInBatch]);


    const recentTestPerformance = useMemo(() => {
        const teacherBatches = teacher.assignedBatchIds;
        const relevantTestEvents = testEvents
            .filter(te => teacherBatches.includes(te.batchId))
            .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        if (relevantTestEvents.length === 0) return null;

        const latestTestEvent = relevantTestEvents[0];
        const recentTestScores = tests.filter(t => t.testEventId === latestTestEvent.id);

        if (recentTestScores.length === 0) return null;

        const totalMarksObtained = recentTestScores.reduce((sum, t) => sum + t.marksObtained, 0);
        const average = (totalMarksObtained / (recentTestScores.length * latestTestEvent.totalMarks)) * 100;
        
        const topPerformer = recentTestScores.reduce((top, current) => (current.marksObtained > top.marksObtained ? current : top), recentTestScores[0]);
        const topStudent = students.find(s => s.id === topPerformer.studentId);

        const needsHelp = recentTestScores.filter(t => (t.marksObtained / latestTestEvent.totalMarks) < 0.5); // Below 50%
        
        return {
            testName: latestTestEvent.name,
            batchName: batches.find(b => b.id === latestTestEvent.batchId)?.name || 'N/A',
            date: latestTestEvent.date,
            average: average.toFixed(2),
            topPerformerName: topStudent?.name || 'N/A',
            topScore: topPerformer.marksObtained,
            totalMarks: latestTestEvent.totalMarks,
            needsHelpCount: needsHelp.length,
        };
    }, [tests, testEvents, teacher.assignedBatchIds, studentIdsInBatch, batches, students]);

    const pastTestsGrouped = useMemo(() => {
        return testEvents
            .filter(te => teacher.assignedBatchIds.includes(te.batchId))
            .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [testEvents, teacher.assignedBatchIds]);

    return (
        <div className="space-y-6">
            <Card title="Teacher Dashboard">
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     <Card className="bg-indigo-50">
                        <div className="flex items-center">
                             <ProgressIcon />
                            <div className="ml-4">
                                <p className="font-semibold text-indigo-800">Total Students</p>
                                <p className="text-3xl font-bold text-slate-800">{studentsInBatch.length}</p>
                            </div>
                        </div>
                    </Card>
                     <Card className="bg-red-50">
                        <div className="flex items-center">
                            <FeesIcon />
                            <div className="ml-4">
                                <p className="font-semibold text-red-800">Pending Fees</p>
                                <p className="text-3xl font-bold text-slate-800">{pendingFeesStudents.length} Students</p>
                                {pendingFeesStudents.length > 0 && (
                                    <Button onClick={() => setIsPendingFeesModalOpen(true)} variant="secondary" className="text-xs py-1 px-2 mt-2">
                                        View Details
                                    </Button>
                                )}
                            </div>
                        </div>
                    </Card>
                    <Card className="bg-yellow-50">
                        <div className="flex items-center">
                             <BirthdayIcon />
                            <div className="ml-4">
                                <p className="font-semibold text-yellow-800">Upcoming Birthdays</p>
                                <p className="text-3xl font-bold text-slate-800">{birthdayStudents.length}</p>
                                {birthdayStudents.length > 0 && (
                                    <Button onClick={() => setIsBirthdayModalOpen(true)} variant="secondary" className="text-xs py-1 px-2 mt-2">
                                        View Names
                                    </Button>
                                )}
                            </div>
                        </div>
                    </Card>
                </div>
            </Card>

            <Card title="Recent Test Performance">
                {recentTestPerformance ? (
                    <div>
                        <div className="flex flex-col sm:flex-row justify-between sm:items-baseline mb-4">
                            <h4 className="font-bold text-lg text-slate-700">{recentTestPerformance.testName} ({recentTestPerformance.batchName})</h4>
                            <span className="text-sm text-slate-500">Date: {new Date(recentTestPerformance.date).toLocaleDateString()}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-center">
                            <div className="p-2">
                                <p className="text-slate-600 font-semibold">Class Average</p>
                                <p className="text-2xl font-bold text-sky-600">{recentTestPerformance.average}%</p>
                            </div>
                            <div className="p-2">
                                <p className="text-slate-600 font-semibold">Top Performer</p>
                                <p className="text-xl font-bold text-green-600 truncate">{recentTestPerformance.topPerformerName}</p>
                                <p className="text-sm text-green-600">({recentTestPerformance.topScore}/{recentTestPerformance.totalMarks} Marks)</p>
                            </div>
                            <div className="p-2">
                                <p className="text-slate-600 font-semibold">Needs Support</p>
                                <p className="text-2xl font-bold text-red-600">{recentTestPerformance.needsHelpCount}</p>
                            </div>
                            <div className="p-2 flex items-center">
                                <Button onClick={() => setIsPastTestsModalOpen(true)} className="w-full h-full" variant="secondary">View Past Records</Button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <p className="text-slate-500 text-center">No test data available for your students yet.</p>
                )}
            </Card>

             <Modal isOpen={isPastTestsModalOpen} onClose={() => setIsPastTestsModalOpen(false)} title="Past Test Records">
                <div className="max-h-[60vh] overflow-y-auto space-y-4">
                    {pastTestsGrouped.map((testEvent) => {
                        const testScores = tests.filter(t => t.testEventId === testEvent.id);
                        if(testScores.length === 0) return null;

                        return (
                        <div key={testEvent.id}>
                            <h4 className="font-semibold text-slate-800 mb-2 bg-slate-100 p-2 rounded-md">{testEvent.name} - {batches.find(b=>b.id === testEvent.batchId)?.name} ({new Date(testEvent.date).toLocaleDateString()})</h4>
                            <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                                <table className="w-full text-left text-sm text-slate-800">
                                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                                        <tr>
                                            <th className="px-4 py-2">Student</th>
                                            <th className="px-4 py-2">Marks</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {testScores.map((test, index) => {
                                            const student = students.find(s => s.id === test.studentId);
                                            return (
                                                <tr key={test.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                                    <td className="px-4 py-2">{student?.name || 'Unknown'}</td>
                                                    <td className="px-4 py-2">{test.marksObtained} / {testEvent.totalMarks}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )})}
                </div>
            </Modal>
             <Modal isOpen={isPendingFeesModalOpen} onClose={() => setIsPendingFeesModalOpen(false)} title="Students with Pending Fees">
                 <div className="max-h-96 overflow-y-auto">
                    {pendingFeesStudents.length > 0 ? (
                        <ul className="space-y-3">
                            {pendingFeesStudents.map(item => (
                                <li key={item.studentId} className="p-4 bg-white rounded-lg shadow border border-slate-200 flex justify-between items-center">
                                    <span className="font-semibold text-slate-800 text-lg">{item.studentName}</span>
                                    <span className="font-bold text-red-600 text-lg">
                                        ₹{item.balance.toLocaleString()}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-slate-600 text-center py-4">No students have pending fees.</p>
                    )}
                </div>
            </Modal>
             <Modal isOpen={isBirthdayModalOpen} onClose={() => setIsBirthdayModalOpen(false)} title="Upcoming Birthdays This Month">
                 <div className="max-h-96 overflow-y-auto">
                    {birthdayStudents.length > 0 ? (
                        <ul className="space-y-3">
                            {birthdayStudents.map(student => (
                                <li key={student.id} className="p-4 bg-white rounded-lg shadow border border-slate-200 flex justify-between items-center">
                                    <span className="font-semibold text-slate-800 text-lg">{student.name}</span>
                                    <span className="font-bold text-slate-600">
                                        {new Date(student.birthday).toLocaleDateString('en-IN', { month: 'long', day: 'numeric' })}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-slate-600 text-center py-4">No upcoming birthdays this month.</p>
                    )}
                </div>
            </Modal>
        </div>
    );
};

const Attendance: React.FC<{ 
    teacher: Teacher; 
    students: Student[];
    attendance: Attendance[];
    setAttendance: React.Dispatch<React.SetStateAction<Attendance[]>>;
    batches: Batch[];
}> = ({ teacher, students, attendance: allAttendance, setAttendance: setAllAttendance, batches }) => {
    const [selectedBatch, setSelectedBatch] = useState(teacher.assignedBatchIds[0] || '');
    const studentsInBatch = useMemo(() => students.filter(s => s.batchIds.includes(selectedBatch)), [selectedBatch, students]);
    const studentIdsInBatch = useMemo(() => studentsInBatch.map(s => s.id), [studentsInBatch]);

    const today = getTodayDateString();

    const isAlreadySubmitted = useMemo(() => {
        return allAttendance.some(a => a.date === today && studentIdsInBatch.includes(a.studentId));
    }, [allAttendance, today, studentIdsInBatch]);
    
    const [todaysAttendance, setTodaysAttendance] = useState<Record<string, 'Present' | 'Absent'>>({});
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [summaryModalOpen, setSummaryModalOpen] = useState(false);
    const [summaryDetails, setSummaryDetails] = useState<{ studentName: string; status: 'Present' | 'Absent' }[]>([]);
    const [selectedStudentForHistory, setSelectedStudentForHistory] = useState<Student | null>(null);

    useEffect(() => {
        if (isAlreadySubmitted) {
            const existingRecords = allAttendance
                .filter(a => a.date === today && studentIdsInBatch.includes(a.studentId))
                .reduce((acc, record) => {
                    acc[record.studentId] = record.status;
                    return acc;
                }, {} as Record<string, 'Present' | 'Absent'>);
            setTodaysAttendance(existingRecords);
        } else {
            const initialAttendance = studentsInBatch.reduce((acc, student) => {
                acc[student.id] = 'Present';
                return acc;
            }, {} as Record<string, 'Present' | 'Absent'>);
            setTodaysAttendance(initialAttendance);
        }
    }, [selectedBatch, studentsInBatch, isAlreadySubmitted, allAttendance, today, studentIdsInBatch]);


    const lastDayAbsentees = useMemo(() => {
        const attendanceDates = [...new Set(allAttendance.map(a => a.date))];
        const pastDates = attendanceDates.filter(d => d !== today).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
        
        if (pastDates.length === 0) return null;

        const lastAttendanceDate = pastDates[0];
        const absenteeIds = allAttendance
            .filter(a => a.date === lastAttendanceDate && a.status === 'Absent' && studentIdsInBatch.includes(a.studentId))
            .map(a => a.studentId);
        
        if (absenteeIds.length === 0) return null;

        const absenteeNames = students
            .filter(s => absenteeIds.includes(s.id))
            .map(s => s.name);
        
        return {
            date: lastAttendanceDate,
            names: absenteeNames,
        };

    }, [allAttendance, studentIdsInBatch, today, students]);

    const openHistoryModal = (student: Student) => {
        setSelectedStudentForHistory(student);
        setHistoryModalOpen(true);
    };

    const studentAttendanceHistory = useMemo(() => allAttendance.filter(
        a => a.studentId === selectedStudentForHistory?.id
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [allAttendance, selectedStudentForHistory]);

    const getBatchName = (batchId: string) => batches.find(b => b.id === batchId)?.name || batchId;

    const handleSubmitAttendance = () => {
        const submittedRecords: Attendance[] = Object.entries(todaysAttendance).map(([studentId, status]) => ({
            studentId,
            date: today,
            status,
        }));

        const otherAttendanceRecords = allAttendance.filter(a => !(a.date === today && studentIdsInBatch.includes(a.studentId)));
        setAllAttendance([...otherAttendanceRecords, ...submittedRecords]);
        
        const details = studentsInBatch.map(student => ({
            studentName: student.name,
            status: todaysAttendance[student.id] || 'Absent',
        }));
        setSummaryDetails(details);
        setSummaryModalOpen(true);
    };

    return (
        <Card title="Mark Attendance">
            <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 p-4 bg-slate-50 rounded-lg shadow-inner space-y-4 md:space-y-0">
                <Select 
                    value={selectedBatch} 
                    onChange={e => setSelectedBatch(e.target.value)} 
                    label="Select Batch"
                    className="w-full md:w-1/2"
                >
                    {teacher.assignedBatchIds.map(bId => <option key={bId} value={bId}>{getBatchName(bId)}</option>)}
                </Select>
                <div className="text-left md:text-right">
                    <p className="font-semibold text-slate-800">Date</p>
                    <p className="text-slate-600">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
            </div>
            
             {lastDayAbsentees && (
                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="font-bold text-yellow-800">Last Day's Absentees ({new Date(lastDayAbsentees.date).toLocaleDateString()})</h4>
                    <p className="text-sm text-yellow-700 mt-2">{lastDayAbsentees.names.join(', ')}</p>
                </div>
            )}

             <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th className="px-6 py-3 tracking-wider">Student Name</th>
                            <th className="px-6 py-3 tracking-wider text-center">Mark Status</th>
                            <th className="px-6 py-3 tracking-wider text-center">History</th>
                        </tr>
                    </thead>
                    <tbody>
                        {studentsInBatch.map((student, index) => (
                            <tr key={student.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                <td className="px-6 py-4 font-medium text-slate-800">{student.name}</td>
                                <td className="px-6 py-4">
                                    <div className="flex justify-center space-x-2">
                                        <button 
                                            onClick={() => setTodaysAttendance(prev => ({ ...prev, [student.id]: 'Present' }))}
                                            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                                                todaysAttendance[student.id] === 'Present' ? 'bg-green-600 text-white shadow-sm' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                            }`}
                                        >Present</button>
                                        <button 
                                            onClick={() => setTodaysAttendance(prev => ({ ...prev, [student.id]: 'Absent' }))}
                                            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                                                todaysAttendance[student.id] === 'Absent' ? 'bg-red-600 text-white shadow-sm' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                            }`}
                                        >Absent</button>
                                    </div>
                                </td>
                                 <td className="px-6 py-4 text-center">
                                    <Button onClick={() => openHistoryModal(student)} variant="secondary" className="text-xs py-1 px-2">
                                        View Record
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Button onClick={handleSubmitAttendance} className="mt-8 w-full text-lg">
                {isAlreadySubmitted ? 'Update Attendance' : 'Submit Attendance'}
            </Button>
            
            <Modal isOpen={historyModalOpen} onClose={() => setHistoryModalOpen(false)} title={`Attendance Record for ${selectedStudentForHistory?.name}`}>
                {studentAttendanceHistory.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-left text-sm">
                             <thead className="sticky top-0 text-xs text-white uppercase bg-slate-700 font-bold z-10">
                                <tr>
                                    <th className="p-2 tracking-wider">Date</th>
                                    <th className="p-2 tracking-wider">Status</th>
                                </tr>
                            </thead>
                             <tbody className="text-slate-800">
                                {studentAttendanceHistory.map((record, index) => (
                                    <tr key={index} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                        <td className="p-2">{new Date(record.date).toLocaleDateString()}</td>
                                        <td className={`p-2 font-medium ${record.status === 'Present' ? 'text-green-600' : 'text-red-600'}`}>
                                            {record.status}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : <p className="text-center text-slate-600 py-4">No past attendance records found.</p>}
            </Modal>
            
            <Modal isOpen={summaryModalOpen} onClose={() => setSummaryModalOpen(false)} title="Attendance Submission Summary">
                <div className="p-4">
                    <p className="text-lg text-slate-800 text-center mb-4">
                        Attendance for {getBatchName(selectedBatch)} on {new Date(today).toLocaleDateString()} has been recorded.
                    </p>
                    <div className="max-h-80 overflow-y-auto border rounded-md">
                         <table className="w-full text-left text-sm">
                            <thead className="sticky top-0 bg-slate-100 z-10">
                                <tr>
                                    <th className="p-2 font-semibold text-slate-600">Student</th>
                                    <th className="p-2 font-semibold text-slate-600">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {summaryDetails.map((detail, index) => (
                                    <tr key={index} className={`border-t ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                        <td className="p-2 text-slate-800">{detail.studentName}</td>
                                        <td className={`p-2 font-medium ${detail.status === 'Present' ? 'text-green-600' : 'text-red-600'}`}>
                                            {detail.status}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="text-center mt-6">
                        <Button onClick={() => setSummaryModalOpen(false)}>Close</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};

const TestsManagement: React.FC<{
    teacher: Teacher;
    students: Student[];
    testEvents: TestEvent[];
    setTestEvents: React.Dispatch<React.SetStateAction<TestEvent[]>>;
    tests: Test[];
    setTests: React.Dispatch<React.SetStateAction<Test[]>>;
    batches: Batch[];
}> = ({ teacher, students, testEvents, setTestEvents, tests, setTests, batches }) => {
    const [isTestModalOpen, setIsTestModalOpen] = useState(false);
    const [isMarksModalOpen, setIsMarksModalOpen] = useState(false);
    const [editingTestEvent, setEditingTestEvent] = useState<TestEvent | null>(null);
    const [formData, setFormData] = useState<Partial<TestEvent>>({});
    const [marksData, setMarksData] = useState<Record<string, number>>({});
    const [testToDelete, setTestToDelete] = useState<TestEvent | null>(null);
    
    const teacherTestEvents = useMemo(() => testEvents.filter(te => teacher.assignedBatchIds.includes(te.batchId)), [testEvents, teacher.assignedBatchIds]);

    const openAddTestModal = () => {
        setEditingTestEvent(null);
        setFormData({ name: '', date: getTodayDateString(), batchId: teacher.assignedBatchIds[0], totalMarks: 100 });
        setIsTestModalOpen(true);
    };

    const openEditTestModal = (testEvent: TestEvent) => {
        setEditingTestEvent(testEvent);
        setFormData(testEvent);
        setIsTestModalOpen(true);
    };

    const openMarksModal = (testEvent: TestEvent) => {
        setEditingTestEvent(testEvent);
        const existingMarks = tests.filter(t => t.testEventId === testEvent.id);
        const marksMap = existingMarks.reduce((acc, t) => {
            acc[t.studentId] = t.marksObtained;
            return acc;
        }, {} as Record<string, number>);
        setMarksData(marksMap);
        setIsMarksModalOpen(true);
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleTestSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingTestEvent) {
            setTestEvents(testEvents.map(te => te.id === editingTestEvent.id ? { ...te, ...formData } as TestEvent : te));
        } else {
            const newTestEvent: TestEvent = {
                id: `te-${Date.now()}`,
                name: formData.name || 'New Test',
                date: formData.date || getTodayDateString(),
                batchId: formData.batchId || '',
                totalMarks: Number(formData.totalMarks) || 0,
            };
            setTestEvents(prev => [...prev, newTestEvent]);
        }
        setIsTestModalOpen(false);
    };

    const confirmDeleteTest = () => {
        if (!testToDelete) return;
        setTestEvents(prev => prev.filter(te => te.id !== testToDelete.id));
        setTests(prev => prev.filter(t => t.testEventId !== testToDelete.id));
        setTestToDelete(null);
    };

    const handleMarksChange = (studentId: string, value: string) => {
        setMarksData(prev => ({ ...prev, [studentId]: Number(value) }));
    };

    const handleMarksSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!editingTestEvent) return;

        const newScores = Object.entries(marksData).map(([studentId, marks]) => ({
            id: `test-${editingTestEvent.id}-${studentId}`,
            testEventId: editingTestEvent.id,
            studentId,
            marksObtained: marks,
        }));
        
        // Filter out old scores for this test and add the new/updated ones
        const otherTests = tests.filter(t => t.testEventId !== editingTestEvent.id);
        setTests([...otherTests, ...newScores]);
        
        setIsMarksModalOpen(false);
    };

    const getBatchName = (batchId: string) => batches.find(b => b.id === batchId)?.name || batchId;
    const studentsInSelectedBatch = students.filter(s => s.batchIds.includes(editingTestEvent?.batchId || ''));

    return (
        <Card title="Manage Tests">
             <div className="flex justify-end mb-4">
                <Button onClick={openAddTestModal}>Create New Test</Button>
            </div>
             <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th className="px-6 py-3 tracking-wider">Test Name</th>
                            <th className="px-6 py-3 tracking-wider">Batch</th>
                            <th className="px-6 py-3 tracking-wider">Date</th>
                            <th className="px-6 py-3 tracking-wider">Total Marks</th>
                            <th className="px-6 py-3 tracking-wider text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teacherTestEvents.map((te, index) => (
                             <tr key={te.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                <td className="px-6 py-4 font-medium">{te.name}</td>
                                <td className="px-6 py-4">{getBatchName(te.batchId)}</td>
                                <td className="px-6 py-4">{new Date(te.date).toLocaleDateString()}</td>
                                <td className="px-6 py-4">{te.totalMarks}</td>
                                <td className="px-6 py-4 flex flex-wrap gap-2 justify-center">
                                    <Button onClick={() => openMarksModal(te)} variant="primary" className="text-xs py-1 px-2">Enter/Edit Marks</Button>
                                    <Button onClick={() => openEditTestModal(te)} variant="secondary" className="text-xs py-1 px-2">Edit Details</Button>
                                    <Button onClick={() => setTestToDelete(te)} variant="danger" className="text-xs py-1 px-2">Delete</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isTestModalOpen} onClose={() => setIsTestModalOpen(false)} title={editingTestEvent ? 'Edit Test' : 'Create New Test'}>
                <form onSubmit={handleTestSubmit} className="space-y-4">
                    <Input label="Test Name" name="name" value={formData.name || ''} onChange={handleFormChange} required />
                    <Input label="Date" name="date" type="date" value={formData.date || ''} onChange={handleFormChange} required />
                    <Select label="Batch" name="batchId" value={formData.batchId || ''} onChange={handleFormChange} required>
                         {teacher.assignedBatchIds.map(bId => <option key={bId} value={bId}>{getBatchName(bId)}</option>)}
                    </Select>
                    <Input label="Total Marks" name="totalMarks" type="number" value={formData.totalMarks || ''} onChange={handleFormChange} required />
                     <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={() => setIsTestModalOpen(false)}>Cancel</Button>
                        <Button type="submit">{editingTestEvent ? 'Save Changes' : 'Create Test'}</Button>
                    </div>
                </form>
            </Modal>

            <Modal isOpen={isMarksModalOpen} onClose={() => setIsMarksModalOpen(false)} title={`Enter Marks for ${editingTestEvent?.name}`}>
                <form onSubmit={handleMarksSubmit}>
                    <div className="max-h-[60vh] overflow-y-auto p-1 space-y-4">
                    {studentsInSelectedBatch.map(student => (
                        <div key={student.id} className="grid grid-cols-3 items-center gap-4">
                            <label htmlFor={`marks-${student.id}`} className="col-span-2 font-medium text-slate-700">{student.name}</label>
                            <Input
                                id={`marks-${student.id}`}
                                type="number"
                                value={marksData[student.id] || ''}
                                onChange={(e) => handleMarksChange(student.id, e.target.value)}
                                placeholder="Marks"
                                max={editingTestEvent?.totalMarks}
                                min="0"
                                className="text-right"
                                label=""
                            />
                        </div>
                    ))}
                    </div>
                     <div className="flex justify-end space-x-2 pt-6">
                        <Button type="button" variant="secondary" onClick={() => setIsMarksModalOpen(false)}>Cancel</Button>
                        <Button type="submit">Save Marks</Button>
                    </div>
                </form>
            </Modal>
            
            <Modal isOpen={!!testToDelete} onClose={() => setTestToDelete(null)} title="Confirm Test Deletion">
                <div className="text-center">
                    <p className="text-slate-600 mb-6">
                        Are you sure you want to delete the test <strong>{testToDelete?.name}</strong>? 
                        This will also remove all associated student scores. This action cannot be undone.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Button variant="secondary" onClick={() => setTestToDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={confirmDeleteTest}>Yes, Delete Test</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};

const AddStudent: React.FC<{
    teacher: Teacher;
    students: Student[];
    setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
    setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
    batches: Batch[];
}> = ({ teacher, students, setStudents, setFees, batches }) => {
    const initialFormState = {
        name: '',
        fatherName: '',
        whatsappNumber: '',
        birthday: '',
        batchIds: teacher.assignedBatchIds.length > 0 ? [teacher.assignedBatchIds[0]] : [],
        totalFees: 50000,
        paidFees: 0,
    };
    const [formData, setFormData] = useState<Partial<Student & { totalFees: number, paidFees: number }>>(initialFormState);
    const [showSuccess, setShowSuccess] = useState(false);
    
    const teacherBatches = useMemo(() => batches.filter(b => teacher.assignedBatchIds.includes(b.id)), [batches, teacher.assignedBatchIds]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (name === "batchIds") {
             setFormData(prev => ({ ...prev, [name]: [value] }));
        } else if (type === 'number') {
            setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
        } else {
             setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const studentId = `student-${Date.now()}`;
        const newUIN = `UIN2024${(students.length + 1).toString().padStart(3, '0')}`;

        const selectedBatchId = formData.batchIds?.[0];
        const studentBatch = batches.find(b => b.id === selectedBatchId);
        
        const newStudent: Student = {
            id: studentId,
            uin: newUIN,
            parentId: `parent-${Date.now()}`,
            profilePicture: `https://picsum.photos/seed/${studentId}/200`,
            name: formData.name || 'Unnamed Student',
            fatherName: formData.fatherName || '',
            whatsappNumber: formData.whatsappNumber || '',
            birthday: formData.birthday || new Date().toISOString().split('T')[0],
            batchIds: formData.batchIds || [],
            academicYear: studentBatch?.academicYear || '2024-2025',
        };
        setStudents(prev => [...prev, newStudent]);
        
        const newFee: Fee = {
            studentId,
            total: formData.totalFees || 0,
            paid: formData.paidFees || 0,
            balance: (formData.totalFees || 0) - (formData.paidFees || 0),
        };
        setFees(prev => [...prev, newFee]);

        setFormData(initialFormState);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
    };

    return (
        <Card title="Add a New Student">
            <p className="text-slate-600 mb-6">Enter the details of the newly admitted student. The student will be added to the institute's central database.</p>
            <form onSubmit={handleFormSubmit} className="space-y-4 max-w-lg mx-auto">
                <Input label="Student Name" name="name" value={formData.name || ''} onChange={handleFormChange} required/>
                <Input label="Father's Name" name="fatherName" value={formData.fatherName || ''} onChange={handleFormChange} required/>
                <Input label="WhatsApp Number" name="whatsappNumber" value={formData.whatsappNumber || ''} onChange={handleFormChange} required/>
                <Input label="Date of Birth" name="birthday" type="date" value={formData.birthday || ''} onChange={handleFormChange} required/>
                <Select label="Batch" name="batchIds" value={formData.batchIds?.[0] || ''} onChange={handleFormChange} required>
                    {teacherBatches.map(batch => (
                        <option key={batch.id} value={batch.id}>{batch.name}</option>
                    ))}
                </Select>
                <Input label="Total Fees" name="totalFees" type="number" value={formData.totalFees ?? ''} onChange={handleFormChange} required/>
                <Input label="Fees Paid Initially" name="paidFees" type="number" value={formData.paidFees ?? ''} onChange={handleFormChange} required/>
                <div className="flex items-center space-x-4 pt-4 h-12">
                    <Button type="submit" className="w-full">Add Student</Button>
                    {showSuccess && <p className="text-green-600 font-semibold animate-pulse">Student added successfully!</p>}
                </div>
            </form>
        </Card>
    );
};


const TeacherCommunication = () => {
    const [message, setMessage] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    const handleSendMessage = () => {
        if (message.trim() === '') return;

        console.log("Sending message:", message);

        setMessage('');
        setShowSuccess(true);
        setTimeout(() => {
            setShowSuccess(false);
        }, 2000);
    };
    
    return (
        <Card title="Communication">
            <div className="space-y-4">
                <Select label="Send message to:">
                    <option>Admin</option>
                    <option>Parent of Rohan Kumar</option>
                    <option>Parent of Anjali Patel</option>
                </Select>
                <textarea 
                    className="w-full p-2 border rounded-md" 
                    rows={4} 
                    placeholder="Type your message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                />
                <div className="flex items-center space-x-4 h-10">
                    <Button onClick={handleSendMessage}>Send Message</Button>
                    {showSuccess && <p className="text-green-600 font-semibold animate-pulse">Message sent successfully!</p>}
                </div>
            </div>
        </Card>
    );
};

const ProfileManagement: React.FC<{
    user: Teacher;
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
}> = ({ user, setUsers }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (user.password !== currentPassword) {
            setError('The current password you entered is incorrect.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('The new passwords do not match.');
            return;
        }
        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        
        setUsers(prevUsers => prevUsers.map(u => 
            u.id === user.id ? { ...u, password: newPassword } : u
        ));
        
        setSuccess('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setSuccess(''), 3000);
    };
    
    return (
        <Card title="Manage Your Profile" className="max-w-2xl mx-auto">
            <div className="space-y-4 mb-8 p-4 border rounded-md bg-slate-50">
                <p><strong>Name:</strong> {user.name}</p>
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>Role:</strong> {user.role}</p>
                <p><strong>Subject:</strong> {user.subject}</p>
            </div>
            <Card title="Change Password">
                 <form onSubmit={handleSubmit} className="space-y-4">
                    {error && <p className="text-red-500 text-sm text-center bg-red-50 p-2 rounded-md">{error}</p>}
                    {success && <p className="text-green-600 text-sm text-center bg-green-50 p-2 rounded-md">{success}</p>}
                    <Input id="currentPassword" label="Current Password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                    <Input id="newPassword" label="New Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                    <Input id="confirmPassword" label="Confirm New Password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                    <div className="text-right">
                        <Button type="submit">Change Password</Button>
                    </div>
                </form>
            </Card>
        </Card>
    );
};


const navItems = [
    { name: 'Dashboard', icon: DashboardIcon },
    { name: 'Attendance', icon: AttendanceIcon },
    { name: 'Tests', icon: TestIcon },
    { name: 'Add Student', icon: AddStudentIcon },
    { name: 'Communication', icon: CommunicationIcon },
    { name: 'Profile', icon: ProfileIcon },
];

interface TeacherProps {
  user: Teacher;
  onLogout: () => void;
  // All state passed from App.tsx
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  fees: Fee[];
  setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
  batches: Batch[];
  attendance: Attendance[];
  setAttendance: React.Dispatch<React.SetStateAction<Attendance[]>>;
  testEvents: TestEvent[];
  setTestEvents: React.Dispatch<React.SetStateAction<TestEvent[]>>;
  tests: Test[];
  setTests: React.Dispatch<React.SetStateAction<Test[]>>;
  users: (User | Teacher | Parent)[];
  setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
}

const TeacherPortal: React.FC<TeacherProps> = ({ 
    user, 
    onLogout,
    students, setStudents,
    fees, setFees,
    batches,
    attendance, setAttendance,
    testEvents, setTestEvents,
    tests, setTests,
    users, setUsers
}) => {
    const [activeView, setActiveView] = useState('Dashboard');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const isBirthday = user.dob?.substring(5) === getTodayMonthDay();

    const renderActiveView = () => {
        switch(activeView) {
            case 'Dashboard':
                return <TeacherDashboard teacher={user} students={students} tests={tests} testEvents={testEvents} batches={batches} fees={fees} />;
            case 'Attendance':
                return <Attendance teacher={user} students={students} attendance={attendance} setAttendance={setAttendance} batches={batches} />;
            case 'Tests':
                return <TestsManagement teacher={user} students={students} tests={tests} setTests={setTests} testEvents={testEvents} setTestEvents={setTestEvents} batches={batches} />;
            case 'Add Student':
                return <AddStudent teacher={user} students={students} setStudents={setStudents} setFees={setFees} batches={batches} />;
            case 'Communication':
                return <TeacherCommunication />;
            case 'Profile':
                return <ProfileManagement user={user} setUsers={setUsers} />;
            default:
                return <TeacherDashboard teacher={user} students={students} tests={tests} testEvents={testEvents} batches={batches} fees={fees}/>;
        }
    }

    return (
        <div className="relative min-h-screen bg-slate-100 lg:flex">
            {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" />}

            <aside className={`fixed inset-y-0 left-0 w-64 bg-slate-800 text-white flex flex-col transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static transition-transform duration-300 ease-in-out z-50`}>
                <div className="p-4 border-b border-slate-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold">APPS Teacher</h2>
                     <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-1 rounded-md hover:bg-slate-700">
                        <XIcon />
                    </button>
                </div>
                <nav className="flex-1 p-2 space-y-2">
                    {navItems.map(item => (
                        <button
                            key={item.name}
                            onClick={() => {
                                setActiveView(item.name);
                                setIsSidebarOpen(false);
                            }}
                            className={`w-full flex items-center space-x-3 p-2 rounded-md text-left transition-colors ${activeView === item.name ? 'bg-indigo-600' : 'hover:bg-slate-700'}`}
                        >
                            <item.icon />
                            <span>{item.name}</span>
                        </button>
                    ))}
                </nav>
            </aside>
            <main className="flex-1 flex flex-col w-full">
                <header className="bg-white shadow-sm p-4 flex justify-between items-center">
                     <div className="flex items-center space-x-2">
                         <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 rounded-md text-slate-500 hover:bg-slate-100">
                            <MenuIcon />
                        </button>
                        <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">Welcome, {user.name}</h1>
                    </div>
                    <Button onClick={onLogout} variant="secondary">Logout</Button>
                </header>
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto pb-10">
                    {isBirthday && (
                        <div className="mb-6 p-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-lg shadow-lg text-center">
                            <h3 className="text-2xl font-bold">Happy Birthday, {user.name}!</h3>
                            <p>APPS Education wishes you a wonderful day!</p>
                        </div>
                    )}
                    {renderActiveView()}
                </div>
            </main>
            <footer className="absolute bottom-0 left-0 right-0 bg-slate-800 text-white text-center p-2 text-xs">
                Exclusively build by 'APPS Education', Contact: 9960690690
            </footer>
        </div>
    );
};

export default TeacherPortal;