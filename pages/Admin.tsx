import React, { useState, useMemo, useEffect } from 'react';
import { User, Role, Teacher, Student, Fee, Batch, Payment, Test, TestEvent, Attendance, Parent } from '../types';
import { Card, Button, Input, Modal, Select } from '../components/UI';
import { DashboardIcon, StudentsIcon, TeachersIcon, FeesIcon, ParentsIcon, BatchesIcon, BellIcon, DownloadIcon, WarningIcon, ReportIcon, PrintIcon, BirthdayIcon, CredentialsIcon, IdCardIcon, ProfileIcon, MenuIcon, XIcon } from '../components/Icons';

declare const window: any;
declare const XLSX: any;

const getTodayMonthDay = () => {
    const today = new Date();
    return `${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
};

interface AdminDashboardProps {
    students: Student[];
    teachers: Teacher[];
    fees: Fee[];
    batches: Batch[];
    testEvents: TestEvent[];
    tests: Test[];
    onResetData: () => void;
}
const AdminDashboard: React.FC<AdminDashboardProps> = ({ students, teachers, fees, batches, testEvents, tests, onResetData }) => {
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [downloadAcademicYearFilter, setDownloadAcademicYearFilter] = useState('');
    const [downloadBatchFilter, setDownloadBatchFilter] = useState('');
    const [downloadSubjectFilter, setDownloadSubjectFilter] = useState('');

    const feeSummary = useMemo(() => {
        return fees.reduce((acc, fee) => {
            acc.total += fee.total;
            acc.paid += fee.paid;
            acc.balance += fee.balance;
            return acc;
        }, { total: 0, paid: 0, balance: 0});
    }, [fees]);

    const todaysBirthdays = useMemo(() => {
        const todayMonthDay = getTodayMonthDay();
        const birthdayStudents = students.filter(s => s.birthday.substring(5) === todayMonthDay);
        const birthdayTeachers = teachers.filter(t => t.dob.substring(5) === todayMonthDay);
        return { students: birthdayStudents, teachers: birthdayTeachers };
    }, [students, teachers]);
    
    const batchPerformance = useMemo(() => {
        return batches.map(batch => {
            const batchTestEvents = testEvents
                .filter(te => te.batchId === batch.id)
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            
            if (batchTestEvents.length === 0) {
                return { batchName: batch.name, average: 'N/A' };
            }

            const latestTestEvent = batchTestEvents[0];
            const testScores = tests.filter(t => t.testEventId === latestTestEvent.id);

            if (testScores.length === 0) {
                return { batchName: batch.name, average: 'N/A' };
            }

            const totalScore = testScores.reduce((sum, t) => sum + (t.marksObtained / latestTestEvent.totalMarks) * 100, 0);
            const average = totalScore / testScores.length;
            
            return {
                batchName: batch.name,
                average: `${average.toFixed(2)}%`,
                testName: latestTestEvent.name
            };
        });

    }, [batches, testEvents, tests]);
    
    const handleDownload = (e: React.FormEvent) => {
        e.preventDefault();

        let filteredStudents = students;

        if (downloadAcademicYearFilter) {
            filteredStudents = filteredStudents.filter(s => s.academicYear === downloadAcademicYearFilter);
        }

        if (downloadBatchFilter) {
            filteredStudents = filteredStudents.filter(s => s.batchIds.includes(downloadBatchFilter));
        }

        if (downloadSubjectFilter) {
            filteredStudents = filteredStudents.filter(s => {
                const studentBatches = s.batchIds.map(bId => batches.find(b => b.id === bId));
                return studentBatches.some(b => b?.subject === downloadSubjectFilter);
            });
        }
        
        const reportData = filteredStudents.map(student => {
            const studentFee = fees.find(f => f.studentId === student.id);
            const studentBatches = student.batchIds.map(bId => batches.find(b => b.id === bId)?.name).join(', ');
            return {
                'UIN': student.uin,
                'Student Name': student.name,
                'Father Name': student.fatherName,
                'Academic Year': student.academicYear,
                'WhatsApp Number': student.whatsappNumber,
                'Birthday': student.birthday,
                'Batches': studentBatches,
                'Total Fees': studentFee?.total || 0,
                'Paid Fees': studentFee?.paid || 0,
                'Balance': studentFee?.balance || 0,
            };
        });

        if(reportData.length === 0) {
            alert("No data found for the selected filters.");
            return;
        }

        const worksheet = XLSX.utils.json_to_sheet(reportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Student Data");
        XLSX.writeFile(workbook, `APPS_Student_Data_${new Date().toISOString().split('T')[0]}.xlsx`);
    }
    
    const handleConfirmReset = () => {
        onResetData();
        setIsResetModalOpen(false);
    };

    return (
    <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <Card title="Admin Dashboard">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card title="At a Glance">
                            <div className="space-y-4">
                                <div className="flex justify-between items-baseline">
                                    <span className="font-semibold text-slate-600">Total Students</span>
                                    <span className="font-bold text-2xl text-indigo-600">{students.length}</span>
                                </div>
                                <div className="flex justify-between items-baseline">
                                    <span className="font-semibold text-slate-600">Total Teachers</span>
                                    <span className="font-bold text-2xl text-sky-600">{teachers.length}</span>
                                </div>
                            </div>
                        </Card>
                        <Card title="Fees Collection Overview">
                            <div className="space-y-4">
                                <div className="flex justify-between items-baseline">
                                    <span className="font-semibold text-slate-600">Total Fees</span>
                                    <span className="font-bold text-lg text-slate-800">₹{feeSummary.total.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between items-baseline">
                                    <span className="font-semibold text-slate-600">Collected</span>
                                    <span className="font-bold text-lg text-green-600">₹{feeSummary.paid.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between items-baseline">
                                    <span className="font-semibold text-slate-600">Balance</span>
                                    <span className="font-bold text-lg text-red-600">₹{feeSummary.balance.toLocaleString()}</span>
                                </div>
                            </div>
                        </Card>
                         <Card title="Batch Performance Overview" className="md:col-span-2">
                            <div className="space-y-3">
                                {batchPerformance.map(perf => (
                                    <div key={perf.batchName}>
                                        <div className="flex justify-between items-baseline">
                                            <span className="font-semibold text-slate-600 truncate pr-2">{perf.batchName}</span>
                                            <span className={`font-bold text-lg ${perf.average === 'N/A' ? 'text-slate-500' : 'text-indigo-600'}`}>{perf.average}</span>
                                        </div>
                                        {perf.testName && <p className="text-xs text-slate-500 text-right">({perf.testName})</p>}
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>
                </Card>
            </div>
            <div>
                 <Card title="Today's Birthdays" className="bg-yellow-50">
                    {todaysBirthdays.students.length === 0 && todaysBirthdays.teachers.length === 0 ? (
                        <p className="text-center text-slate-500">No birthdays today.</p>
                    ) : (
                        <div className="space-y-3 max-h-80 overflow-y-auto">
                            {todaysBirthdays.students.map(s => (
                                <div key={s.id} className="flex items-center space-x-3 p-2 bg-white rounded-md shadow-sm">
                                    <BirthdayIcon />
                                    <div>
                                        <p className="font-semibold text-slate-800">{s.name}</p>
                                        <p className="text-xs text-slate-500">Student</p>
                                    </div>
                                </div>
                            ))}
                            {todaysBirthdays.teachers.map(t => (
                                <div key={t.id} className="flex items-center space-x-3 p-2 bg-white rounded-md shadow-sm">
                                    <BirthdayIcon />
                                    <div>
                                        <p className="font-semibold text-slate-800">{t.name}</p>
                                        <p className="text-xs text-slate-500">Teacher</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </div>
        <Card title="Data Management">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h4 className="font-semibold text-slate-800 mb-2">Download Reports</h4>
                    <form onSubmit={handleDownload} className="space-y-4 p-4 bg-slate-50 rounded-lg border">
                        <Select label="Filter by Academic Year" value={downloadAcademicYearFilter} onChange={e => setDownloadAcademicYearFilter(e.target.value)}>
                            <option value="">All Years</option>
                            {[...new Set(students.map(s => s.academicYear))].sort().reverse().map(y => <option key={y} value={y}>{y}</option>)}
                        </Select>
                        <Select label="Filter by Batch" value={downloadBatchFilter} onChange={e => setDownloadBatchFilter(e.target.value)}>
                            <option value="">All Batches</option>
                            {batches.map(b => <option key={b.id} value={b.id}>{b.name} ({b.academicYear})</option>)}
                        </Select>
                         <Select label="Filter by Subject" value={downloadSubjectFilter} onChange={e => setDownloadSubjectFilter(e.target.value)}>
                            <option value="">All Subjects</option>
                            {[...new Set(batches.map(b => b.subject))].map(s => <option key={s} value={s}>{s}</option>)}
                        </Select>
                        <Button type="submit" className="w-full flex items-center justify-center space-x-2">
                            <DownloadIcon />
                            <span>Download Data (.xlsx)</span>
                        </Button>
                    </form>
                </div>
                 <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                    <h4 className="font-semibold text-red-800 mb-2">Danger Zone</h4>
                    <p className="text-sm text-red-700 mb-4">This action will reset all students, teachers, fees, and other data to the original demo state. This cannot be undone.</p>
                    <Button variant="danger" onClick={() => setIsResetModalOpen(true)} className="w-full flex items-center justify-center space-x-2">
                        <WarningIcon />
                        <span>Reset All Data</span>
                    </Button>
                </div>
            </div>
        </Card>
        <Modal isOpen={isResetModalOpen} onClose={() => setIsResetModalOpen(false)} title="Confirm Data Reset">
            <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                    <WarningIcon />
                </div>
                <p className="text-lg font-semibold text-slate-800 my-2">Are you sure?</p>
                <p className="text-slate-600 mb-6">This will permanently delete all current data and restore the initial demo data. This action cannot be undone.</p>
                <div className="flex justify-center space-x-4">
                    <Button variant="secondary" onClick={() => setIsResetModalOpen(false)}>Cancel</Button>
                    <Button variant="danger" onClick={handleConfirmReset}>Yes, Reset Data</Button>
                </div>
            </div>
        </Modal>
    </div>
    )
};

interface StudentManagementProps {
    students: Student[];
    setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
    fees: Fee[];
    setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
    batches: Batch[];
    payments: Payment[];
    setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
    tests: Test[];
    setTests: React.Dispatch<React.SetStateAction<Test[]>>;
    onGenerateReport: (student: Student) => void;
    users: (User | Teacher | Parent)[];
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
}


interface IdCardProps {
    student: Student;
    batches: Batch[];
}
const IdCardComponent: React.FC<IdCardProps> = ({ student, batches }) => {
    const studentBatches = student.batchIds.map(bId => batches.find(b => b.id === bId)?.name).join(', ');

    return (
        <div id="printable-id-card">
            <div className="w-[325px] h-[525px] bg-white border-2 border-slate-300 rounded-2xl shadow-2xl p-4 flex flex-col font-sans mx-auto">
                {/* Header */}
                <div className="text-center pb-2 border-b-2 border-indigo-600">
                    <h3 className="text-xl font-bold text-indigo-700">APPS Education</h3>
                    <p className="text-xs text-slate-500">Student ID Card</p>
                </div>

                {/* Photo and Name */}
                <div className="flex-grow flex flex-col items-center justify-center space-y-3 pt-4">
                    <img 
                        src={student.profilePicture} 
                        alt={student.name} 
                        className="w-40 h-40 rounded-full object-cover ring-4 ring-indigo-200"
                    />
                    <h2 className="text-2xl font-bold text-slate-800 text-center">{student.name}</h2>
                </div>

                {/* Details */}
                <div className="space-y-2 text-sm text-slate-700 pb-4">
                    <div className="flex justify-between items-center">
                        <span className="font-semibold">UIN:</span>
                        <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">{student.uin}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="font-semibold">Father's Name:</span>
                        <span className="truncate">{student.fatherName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="font-semibold">Date of Birth:</span>
                        <span className="truncate">{new Date(student.birthday).toLocaleDateString('en-GB')}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="font-semibold">Academic Year:</span>
                        <span className="truncate">{student.academicYear}</span>
                    </div>
                    <div className="flex flex-col text-right">
                        <span className="font-semibold text-left mb-1">Batches:</span>
                        <span>{studentBatches}</span>
                    </div>
                </div>

                {/* Footer */}
                <div className="h-4 bg-gradient-to-r from-sky-500 to-indigo-600 rounded-b-lg -m-4 mt-4"></div>
            </div>
        </div>
    );
};


const StudentManagement: React.FC<StudentManagementProps> = ({ students, setStudents, fees, setFees, batches, payments, setPayments, tests, setTests, onGenerateReport, users, setUsers }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingStudent, setEditingStudent] = useState<Student | null>(null);
    const [formData, setFormData] = useState<Partial<Student & { totalFees: number, paidFees: number, parentName: string, parentEmail: string, parentPassword: string }>>({});
    const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
    const [studentForIdCard, setStudentForIdCard] = useState<Student | null>(null);

    const academicYears = useMemo(() => {
        return [...new Set(batches.map(b => b.academicYear))].sort().reverse();
    }, [batches]);

    const openAddModal = () => {
        const latestAcademicYear = academicYears.length > 0 ? academicYears[0] : `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;
        const newUIN = `UIN2024${(students.length + 1).toString().padStart(3, '0')}`;
        setEditingStudent(null);
        setFormData({ 
            uin: newUIN, name: '', fatherName: '', whatsappNumber: '', birthday: '', batchIds: [], academicYear: latestAcademicYear,
            totalFees: 50000, paidFees: 0,
            parentName: '', parentEmail: '', parentPassword: 'password123'
        });
        setIsModalOpen(true);
    };

    const openEditModal = (student: Student) => {
        const studentFee = fees.find(f => f.studentId === student.id);
        setEditingStudent(student);
        setFormData({
            ...student,
            totalFees: studentFee?.total || 0,
            paidFees: studentFee?.paid || 0,
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingStudent(null);
        setFormData({});
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if ((e.target as HTMLInputElement).type === 'number') {
            setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
        } else {
             setFormData(prev => ({ ...prev, [name]: value }));
        }
    };
    
    const handleBatchChange = (batchId: string) => {
        const currentBatches = formData.batchIds || [];
        const newBatches = currentBatches.includes(batchId)
            ? currentBatches.filter(id => id !== batchId)
            : [...currentBatches, batchId];
        setFormData(prev => ({ ...prev, batchIds: newBatches }));
    };
    
    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingStudent) {
            // Edit existing student
            const updatedStudentData = { ...editingStudent, ...formData };
            setStudents(students.map(s => s.id === editingStudent.id ? updatedStudentData as Student : s));
            // Edit Fee
            setFees(fees.map(f => f.studentId === editingStudent.id ? { 
                ...f, 
                total: formData.totalFees || 0,
                paid: formData.paidFees || 0,
                balance: (formData.totalFees || 0) - (formData.paidFees || 0)
             } : f));
        } else {
            // === Add new student and parent ===
            // 1. Create Parent
            const parentId = `parent-${Date.now()}`;
            const newParent: Parent = {
                id: parentId,
                name: formData.parentName || `${formData.fatherName}`,
                email: formData.parentEmail || '',
                password: formData.parentPassword || 'password123',
                role: Role.PARENT,
                childId: '' // Will be set next
            };

            // 2. Create Student
            const studentId = `student-${Date.now()}`;
            const newStudent: Student = {
                id: studentId,
                uin: formData.uin || `UIN-ERR-${Date.now()}`,
                parentId: parentId,
                profilePicture: `https://picsum.photos/seed/${studentId}/200`,
                name: formData.name || 'Unnamed Student',
                fatherName: formData.fatherName || '',
                whatsappNumber: formData.whatsappNumber || '',
                birthday: formData.birthday || new Date().toISOString().split('T')[0],
                batchIds: formData.batchIds || [],
                academicYear: formData.academicYear || '2024-2025',
            };
            
            // 3. Link parent to student
            newParent.childId = studentId;

            // 4. Update state
            setUsers(prev => [...prev, newParent]);
            setStudents(prev => [...prev, newStudent]);
            
            // 5. Add new fee
            const newFee: Fee = {
                studentId,
                total: formData.totalFees || 0,
                paid: formData.paidFees || 0,
                balance: (formData.totalFees || 0) - (formData.paidFees || 0),
            };
            setFees(prev => [...prev, newFee]);
        }
        closeModal();
    };

    const confirmDeleteStudent = () => {
        if (!studentToDelete) return;
        setStudents(prev => prev.filter(s => s.id !== studentToDelete.id));
        setFees(prev => prev.filter(f => f.studentId !== studentToDelete.id));
        setPayments(prev => prev.filter(p => p.studentId !== studentToDelete.id));
        setTests(prev => prev.filter(t => t.studentId !== studentToDelete.id));
        setStudentToDelete(null);
    };


    return (
        <Card title="Manage Students">
             <div className="flex justify-end mb-4">
                <Button onClick={openAddModal}>Add New Student</Button>
            </div>
            <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th scope="col" className="px-6 py-3 tracking-wider">UIN</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Father's Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">WhatsApp Number</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Batches</th>
                            <th scope="col" className="px-6 py-3 tracking-wider text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map((s, index) => (
                            <tr key={s.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                <td className="px-6 py-4 font-mono">{s.uin}</td>
                                <td className="px-6 py-4 font-medium">{s.name}</td>
                                <td className="px-6 py-4">{s.fatherName}</td>
                                <td className="px-6 py-4">{s.whatsappNumber}</td>
                                <td className="px-6 py-4">{s.batchIds.map(id => batches.find(b => b.id === id)?.name || id).join(', ')}</td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-2 justify-center">
                                        <Button onClick={() => onGenerateReport(s)} variant="secondary" className="text-xs py-1 px-2 flex items-center space-x-1"><ReportIcon /><span className="hidden sm:inline">Report</span></Button>
                                        <Button onClick={() => setStudentForIdCard(s)} variant="secondary" className="text-xs py-1 px-2 flex items-center space-x-1"><IdCardIcon /><span className="hidden sm:inline">ID Card</span></Button>
                                        <Button onClick={() => openEditModal(s)} variant="secondary" className="text-xs py-1 px-2">Edit</Button>
                                        <Button onClick={() => setStudentToDelete(s)} variant="danger" className="text-xs py-1 px-2">Delete</Button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Modal isOpen={isModalOpen} onClose={closeModal} title={editingStudent ? 'Edit Student' : 'Add New Student'}>
                <form onSubmit={handleFormSubmit} className="space-y-4 max-h-[80vh] overflow-y-auto p-1">
                    <fieldset className="border p-4 rounded-md">
                        <legend className="px-2 font-semibold">Student Details</legend>
                        <div className="space-y-4">
                            <Input label="Unique ID Number (UIN)" name="uin" value={formData.uin || ''} readOnly disabled/>
                            <Input label="Student Name" name="name" value={formData.name || ''} onChange={handleFormChange} required/>
                            <Input label="Father's Name" name="fatherName" value={formData.fatherName || ''} onChange={handleFormChange} required/>
                            <Select label="Academic Year" name="academicYear" value={formData.academicYear || ''} onChange={handleFormChange} required>
                                {academicYears.map(year => <option key={year} value={year}>{year}</option>)}
                            </Select>
                            <Input label="WhatsApp Number" name="whatsappNumber" value={formData.whatsappNumber || ''} onChange={handleFormChange} required/>
                            <Input label="Date of Birth" name="birthday" type="date" value={formData.birthday || ''} onChange={handleFormChange} required/>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Assign Batches</label>
                                <div className="space-y-2 p-2 border rounded-md max-h-40 overflow-y-auto">
                                    {academicYears.map(year => (
                                        <div key={year}>
                                            <h5 className="font-semibold text-sm text-slate-600 mt-2 bg-slate-100 p-1 rounded-sm">{year}</h5>
                                            {batches.filter(b => b.academicYear === year).map(batch => (
                                                <label key={batch.id} className="flex items-center space-x-2 ml-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.batchIds?.includes(batch.id)}
                                                        onChange={() => handleBatchChange(batch.id)}
                                                        className="rounded text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    <span className="text-slate-900">{batch.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </fieldset>
                    
                    <fieldset className="border p-4 rounded-md">
                        <legend className="px-2 font-semibold">Fee Details</legend>
                        <div className="space-y-4">
                            <Input label="Total Fees" name="totalFees" type="number" value={formData.totalFees ?? ''} onChange={handleFormChange} required/>
                            <Input label="Fees Paid" name="paidFees" type="number" value={formData.paidFees ?? ''} onChange={handleFormChange} required/>
                        </div>
                    </fieldset>

                    {!editingStudent && (
                         <fieldset className="border p-4 rounded-md">
                            <legend className="px-2 font-semibold">Parent's Account Details</legend>
                            <div className="space-y-4">
                                <Input label="Parent's Name" name="parentName" value={formData.parentName || ''} onChange={handleFormChange} required placeholder="e.g., Mr. Kumar" />
                                <Input label="Parent's Login Email" name="parentEmail" type="email" value={formData.parentEmail || ''} onChange={handleFormChange} required />
                                <Input label="Parent's Password" name="parentPassword" type="password" value={formData.parentPassword || ''} onChange={handleFormChange} required />
                            </div>
                        </fieldset>
                    )}

                    <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                        <Button type="submit">{editingStudent ? 'Save Changes' : 'Add Student & Create Parent'}</Button>
                    </div>
                </form>
            </Modal>
            <Modal isOpen={!!studentToDelete} onClose={() => setStudentToDelete(null)} title="Confirm Student Deletion">
                <div className="text-center">
                    <p className="text-slate-600 mb-6">
                        Are you sure you want to delete student <strong>{studentToDelete?.name}</strong>? 
                        This will also remove all their associated fee, payment, and test records. This action cannot be undone.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Button variant="secondary" onClick={() => setStudentToDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={confirmDeleteStudent}>Yes, Delete Student</Button>
                    </div>
                </div>
            </Modal>
            <Modal isOpen={!!studentForIdCard} onClose={() => setStudentForIdCard(null)} title="Student ID Card">
                <style>{`
                    @media print {
                        body * { visibility: hidden; }
                        #printable-id-card, #printable-id-card * { visibility: visible; }
                        #printable-id-card { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; }
                        .no-print { display: none !important; }
                    }
                `}</style>
                
                {studentForIdCard && (
                    <IdCardComponent student={studentForIdCard} batches={batches} />
                )}
                
                <div className="flex justify-end space-x-2 mt-6 no-print">
                    <Button variant="secondary" onClick={() => setStudentForIdCard(null)}>Close</Button>
                    <Button onClick={() => window.print()} className="flex items-center space-x-2">
                        <PrintIcon />
                        <span>Print</span>
                    </Button>
                </div>
            </Modal>
        </Card>
    );
};


interface TeacherManagementProps {
    users: (User | Teacher | Parent)[];
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
    batches: Batch[];
}

const TeacherManagement: React.FC<TeacherManagementProps> = ({ users, setUsers, batches }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
    const [formData, setFormData] = useState<Partial<Teacher>>({});
    const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);

    const teachers = useMemo(() => users.filter(u => u.role === Role.TEACHER) as Teacher[], [users]);

    const openAddModal = () => {
        setEditingTeacher(null);
        setFormData({ name: '', email: '', password: 'password123', subject: '', dob: '', contactNumber: '', assignedBatchIds: [] });
        setIsModalOpen(true);
    };

    const openEditModal = (teacher: Teacher) => {
        setEditingTeacher(teacher);
        setFormData(teacher);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingTeacher(null);
        setFormData({});
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleBatchChange = (batchId: string) => {
        const currentBatches = formData.assignedBatchIds || [];
        const newBatches = currentBatches.includes(batchId)
            ? currentBatches.filter(id => id !== batchId)
            : [...currentBatches, batchId];
        setFormData(prev => ({ ...prev, assignedBatchIds: newBatches }));
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingTeacher) {
            // Edit teacher
            const updatedTeacher = { ...editingTeacher, ...formData };
            setUsers(users.map(u => u.id === editingTeacher.id ? updatedTeacher as Teacher : u));
        } else {
            // Add new teacher
            const newTeacher: Teacher = {
                id: `teacher-${Date.now()}`,
                role: Role.TEACHER,
                name: formData.name || '',
                email: formData.email || '',
                password: formData.password || 'password123',
                subject: formData.subject || '',
                dob: formData.dob || '',
                contactNumber: formData.contactNumber || '',
                assignedBatchIds: formData.assignedBatchIds || [],
            };
            setUsers(prev => [...prev, newTeacher]);
        }
        closeModal();
    };

    const confirmDeleteTeacher = () => {
        if (!teacherToDelete) return;
        setUsers(prev => prev.filter(u => u.id !== teacherToDelete.id));
        setTeacherToDelete(null);
    };

    return (
        <Card title="Manage Teachers">
            <div className="flex justify-end mb-4">
                <Button onClick={openAddModal}>Add New Teacher</Button>
            </div>
            <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th scope="col" className="px-6 py-3 tracking-wider">Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Subject</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Email</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Contact</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Batches</th>
                            <th scope="col" className="px-6 py-3 tracking-wider text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teachers.map((t, index) => (
                            <tr key={t.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                <td className="px-6 py-4 font-medium">{t.name}</td>
                                <td className="px-6 py-4">{t.subject}</td>
                                <td className="px-6 py-4">{t.email}</td>
                                <td className="px-6 py-4">{t.contactNumber}</td>
                                <td className="px-6 py-4">{t.assignedBatchIds.map(id => batches.find(b => b.id === id)?.name || id).join(', ')}</td>
                                <td className="px-6 py-4 flex space-x-2 justify-center">
                                    <Button onClick={() => openEditModal(t)} variant="secondary" className="text-xs py-1 px-2">Edit</Button>
                                    <Button onClick={() => setTeacherToDelete(t)} variant="danger" className="text-xs py-1 px-2">Delete</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Modal isOpen={isModalOpen} onClose={closeModal} title={editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <Input label="Name" name="name" value={formData.name || ''} onChange={handleFormChange} required />
                    <Input label="Subject" name="subject" value={formData.subject || ''} onChange={handleFormChange} required />
                    <Input label="Contact Number" name="contactNumber" value={formData.contactNumber || ''} onChange={handleFormChange} required />
                    <Input label="Date of Birth" name="dob" type="date" value={formData.dob || ''} onChange={handleFormChange} required />
                    <fieldset className="border p-4 rounded-md">
                        <legend className="px-2 font-semibold">Login Credentials</legend>
                        <div className="space-y-4">
                            <Input label="Login Email" name="email" type="email" value={formData.email || ''} onChange={handleFormChange} required />
                            <Input label="Password" name="password" type="password" value={formData.password || ''} onChange={handleFormChange} required />
                        </div>
                    </fieldset>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Assign Batches</label>
                        <div className="space-y-2 p-2 border rounded-md max-h-40 overflow-y-auto">
                            {batches.map(batch => (
                                <label key={batch.id} className="flex items-center space-x-2">
                                    <input
                                        type="checkbox"
                                        checked={formData.assignedBatchIds?.includes(batch.id)}
                                        onChange={() => handleBatchChange(batch.id)}
                                        className="rounded text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="text-slate-900">{batch.name}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                        <Button type="submit">{editingTeacher ? 'Save Changes' : 'Add Teacher'}</Button>
                    </div>
                </form>
            </Modal>
             <Modal isOpen={!!teacherToDelete} onClose={() => setTeacherToDelete(null)} title="Confirm Teacher Deletion">
                <div className="text-center">
                    <p className="text-slate-600 mb-6">
                        Are you sure you want to delete teacher <strong>{teacherToDelete?.name}</strong>? 
                        This action cannot be undone.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Button variant="secondary" onClick={() => setTeacherToDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={confirmDeleteTeacher}>Yes, Delete Teacher</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};


interface FeesManagementProps {
    fees: Fee[];
    setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
    students: Student[];
    payments: Payment[];
    setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
}
const FeesManagement: React.FC<FeesManagementProps> = ({ fees, setFees, students, payments, setPayments }) => {
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
    const [paymentAmount, setPaymentAmount] = useState(0);

    const getStudentName = (studentId: string) => students.find(s => s.id === studentId)?.name || studentId;
    
    const openHistoryModal = (studentId: string) => {
        setSelectedStudent(students.find(s => s.id === studentId) || null);
        setHistoryModalOpen(true);
    };

    const openPaymentModal = (studentId: string) => {
        setSelectedStudent(students.find(s => s.id === studentId) || null);
        setPaymentAmount(0);
        setPaymentModalOpen(true);
    };
    
    const handleAddPayment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStudent || paymentAmount <= 0) return;

        // Add to payments history
        const newPayment: Payment = {
            id: `pay-${Date.now()}`,
            studentId: selectedStudent.id,
            amount: paymentAmount,
            date: new Date().toISOString().split('T')[0]
        };
        setPayments(prev => [...prev, newPayment]);

        // Update fee summary
        setFees(fees.map(f => f.studentId === selectedStudent.id ? {
            ...f,
            paid: f.paid + paymentAmount,
            balance: f.balance - paymentAmount,
        } : f));

        setPaymentModalOpen(false);
        setSelectedStudent(null);
    };

    const studentPayments = payments.filter(p => p.studentId === selectedStudent?.id);

    return (
        <Card title="Manage Fees">
            <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th scope="col" className="px-6 py-3 tracking-wider">Student Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Total</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Paid</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Balance</th>
                            <th scope="col" className="px-6 py-3 tracking-wider text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {fees.map((f, index) => (
                            <tr key={f.studentId} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                <td className="px-6 py-4 font-medium">{getStudentName(f.studentId)}</td>
                                <td className="px-6 py-4">₹{f.total.toLocaleString()}</td>
                                <td className="px-6 py-4">₹{f.paid.toLocaleString()}</td>
                                <td className={`px-6 py-4 font-bold text-center ${f.balance > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>₹{f.balance.toLocaleString()}</td>
                                <td className="px-6 py-4 flex space-x-2 justify-center">
                                    <Button onClick={() => openPaymentModal(f.studentId)} variant="primary" className="text-xs py-1 px-2">Add Payment</Button>
                                    <Button onClick={() => openHistoryModal(f.studentId)} variant="secondary" className="text-xs py-1 px-2">View History</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            <Modal isOpen={historyModalOpen} onClose={() => setHistoryModalOpen(false)} title={`Payment History for ${selectedStudent?.name}`}>
                 {studentPayments.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-left text-sm">
                             <thead className="sticky top-0 text-xs text-white uppercase bg-slate-700 font-bold">
                                <tr>
                                    <th className="p-2 tracking-wider">Date of Payment</th>
                                    <th className="p-2 tracking-wider text-right">Amount Paid</th>
                                </tr>
                            </thead>
                            <tbody className="text-slate-800">
                                {studentPayments.map((p, index) => (
                                    <tr key={p.id} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                        <td className="p-2">{new Date(p.date).toLocaleDateString()}</td>
                                        <td className="p-2 text-right">₹{p.amount.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : <p className="text-slate-700 text-center py-4">No payment history found.</p>}
            </Modal>

            <Modal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} title={`Add Payment for ${selectedStudent?.name}`}>
                <form onSubmit={handleAddPayment} className="space-y-4">
                    <Input label="Payment Amount" type="number" value={paymentAmount} onChange={e => setPaymentAmount(Number(e.target.value))} required min="1" />
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={() => setPaymentModalOpen(false)}>Cancel</Button>
                        <Button type="submit">Add Payment</Button>
                    </div>
                </form>
            </Modal>
        </Card>
    );
};

interface BatchManagementProps {
    batches: Batch[];
    setBatches: React.Dispatch<React.SetStateAction<Batch[]>>;
    students: Student[];
    setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
    users: (User | Teacher | Parent)[];
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
    testEvents: TestEvent[];
    setTestEvents: React.Dispatch<React.SetStateAction<TestEvent[]>>;
    tests: Test[];
    setTests: React.Dispatch<React.SetStateAction<Test[]>>;
}
const BatchManagement: React.FC<BatchManagementProps> = ({ batches, setBatches, students, setStudents, users, setUsers, testEvents, setTestEvents, tests, setTests }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
    const [formData, setFormData] = useState<Partial<Batch>>({});
    const [batchToDelete, setBatchToDelete] = useState<Batch | null>(null);

    const openAddModal = () => {
        setEditingBatch(null);
        setFormData({ name: '', grade: '', subject: '', academicYear: '2024-2025' });
        setIsModalOpen(true);
    };

    const openEditModal = (batch: Batch) => {
        setEditingBatch(batch);
        setFormData(batch);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingBatch(null);
        setFormData({});
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingBatch) {
            setBatches(batches.map(b => b.id === editingBatch.id ? { ...b, ...formData } as Batch : b));
        } else {
            const newBatch: Batch = {
                id: `batch-${Date.now()}`,
                name: formData.name || '',
                grade: formData.grade || '',
                subject: formData.subject || '',
                academicYear: formData.academicYear || '2024-2025',
            };
            setBatches(prev => [...prev, newBatch]);
        }
        closeModal();
    };

    const confirmDeleteBatch = () => {
        if (!batchToDelete) return;
        const batchId = batchToDelete.id;
        // 1. Delete the batch itself
        setBatches(prev => prev.filter(b => b.id !== batchId));

        // 2. Un-assign from students
        setStudents(prev => prev.map(s => ({
            ...s,
            batchIds: s.batchIds.filter(id => id !== batchId)
        })));
        
        // 3. Un-assign from teachers
        setUsers(prev => prev.map(u => {
            if (u.role === Role.TEACHER) {
                const teacher = u as Teacher;
                return { ...teacher, assignedBatchIds: teacher.assignedBatchIds.filter(id => id !== batchId) };
            }
            return u;
        }));
        
        // 4. Find test events associated with this batch
        const testEventIdsToDelete = testEvents
            .filter(te => te.batchId === batchId)
            .map(te => te.id);
        
        // 5. Delete associated test events
        setTestEvents(prev => prev.filter(te => te.batchId !== batchId));
        
        // 6. Delete associated tests (scores)
        setTests(prev => prev.filter(t => !testEventIdsToDelete.includes(t.testEventId)));
        
        setBatchToDelete(null);
    };
    
    return (
        <Card title="Manage Batches">
            <div className="flex justify-end mb-4">
                <Button onClick={openAddModal}>Create New Batch</Button>
            </div>
             <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th scope="col" className="px-6 py-3 tracking-wider">Batch Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Grade</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Subject</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Academic Year</th>
                            <th scope="col" className="px-6 py-3 tracking-wider text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {batches.map((b, index) => (
                             <tr key={b.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                <td className="px-6 py-4 font-medium">{b.name}</td>
                                <td className="px-6 py-4">{b.grade}</td>
                                <td className="px-6 py-4">{b.subject}</td>
                                <td className="px-6 py-4">{b.academicYear}</td>
                                <td className="px-6 py-4 flex space-x-2 justify-center">
                                    <Button onClick={() => openEditModal(b)} variant="secondary" className="text-xs py-1 px-2">Edit</Button>
                                    <Button onClick={() => setBatchToDelete(b)} variant="danger" className="text-xs py-1 px-2">Delete</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Modal isOpen={isModalOpen} onClose={closeModal} title={editingBatch ? 'Edit Batch' : 'Create New Batch'}>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <Input label="Batch Name" name="name" value={formData.name || ''} onChange={handleFormChange} required />
                    <Input label="Grade" name="grade" value={formData.grade || ''} onChange={handleFormChange} required />
                    <Input label="Subject" name="subject" value={formData.subject || ''} onChange={handleFormChange} required />
                    <Input label="Academic Year" name="academicYear" value={formData.academicYear || ''} onChange={handleFormChange} required placeholder="e.g., 2024-2025" />
                     <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
                        <Button type="submit">{editingBatch ? 'Save Changes' : 'Create Batch'}</Button>
                    </div>
                </form>
            </Modal>
            <Modal isOpen={!!batchToDelete} onClose={() => setBatchToDelete(null)} title="Confirm Batch Deletion">
                <div className="text-center">
                    <p className="text-slate-600 mb-6">
                        Are you sure you want to delete the batch <strong>{batchToDelete?.name}</strong>? 
                        This will un-assign it from all students and teachers, and delete all associated tests. This action cannot be undone.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Button variant="secondary" onClick={() => setBatchToDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={confirmDeleteBatch}>Yes, Delete Batch</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};

interface FeeRemindersProps {
    fees: Fee[];
    students: Student[];
    users: (User | Teacher | Parent)[];
}
const FeeReminders: React.FC<FeeRemindersProps> = ({ fees, students, users }) => {
    const [sentReminders, setSentReminders] = useState<string[]>([]);
    const [successMessage, setSuccessMessage] = useState('');

    const studentsWithBalance = useMemo(() => {
        return fees
            .filter(f => f.balance > 0)
            .map(f => {
                const student = students.find(s => s.id === f.studentId);
                const parent = users.find(u => u.id === student?.parentId);
                return {
                    studentId: f.studentId,
                    studentName: student?.name || 'N/A',
                    parentName: parent?.name || 'N/A',
                    contactNumber: student?.whatsappNumber || 'N/A',
                    balance: f.balance,
                };
            }).sort((a,b) => b.balance - a.balance);
    }, [fees, students, users]);
    
    const showSuccessAndFade = (message: string) => {
        setSuccessMessage(message);
        setTimeout(() => {
            setSuccessMessage('');
        }, 3000);
    };

    const handleSendReminder = (studentId: string, studentName: string) => {
        // Simulate sending reminder
        console.log(`Sending reminder for student: ${studentName} (ID: ${studentId})`);
        setSentReminders(prev => [...prev, studentId]);
        showSuccessAndFade(`Reminder sent to parent of ${studentName}.`);
    };

    const handleSendAllReminders = () => {
        const unsentStudents = studentsWithBalance.filter(s => !sentReminders.includes(s.studentId));
        if (unsentStudents.length === 0) {
            showSuccessAndFade('All reminders have already been sent.');
            return;
        }

        const studentIdsToSend = unsentStudents.map(s => s.studentId);
        setSentReminders(prev => [...new Set([...prev, ...studentIdsToSend])]);
        showSuccessAndFade(`Sent reminders to ${studentIdsToSend.length} parents.`);
    };
    
    const unsentCount = studentsWithBalance.filter(s => !sentReminders.includes(s.studentId)).length;


    return (
        <Card title="Fee Payment Reminders">
            <p className="text-slate-600 mb-4">This section lists all students with outstanding fee balances. You can send individual reminders or a bulk reminder to all parents with pending dues.</p>
            
            <div className="flex justify-between items-center mb-6 p-4 bg-slate-50 rounded-lg shadow-inner">
                 <Button 
                    onClick={handleSendAllReminders}
                    disabled={unsentCount === 0}
                 >
                    Send Reminders to All ({unsentCount})
                </Button>
                {successMessage && (
                    <p className="text-green-600 font-semibold animate-pulse">{successMessage}</p>
                )}
            </div>

             <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                <table className="min-w-full text-left text-sm text-slate-800">
                    <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                        <tr>
                            <th scope="col" className="px-6 py-3 tracking-wider">Student Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Parent Name</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Contact</th>
                            <th scope="col" className="px-6 py-3 tracking-wider">Balance Due</th>
                            <th scope="col" className="px-6 py-3 tracking-wider text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {studentsWithBalance.map((s, index) => {
                            const isSent = sentReminders.includes(s.studentId);
                            return (
                                <tr key={s.studentId} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                    <td className="px-6 py-4 font-medium">{s.studentName}</td>
                                    <td className="px-6 py-4">{s.parentName}</td>
                                    <td className="px-6 py-4">{s.contactNumber}</td>
                                    <td className="px-6 py-4 font-bold text-red-600">₹{s.balance.toLocaleString()}</td>
                                    <td className="px-6 py-4 text-center">
                                        <Button 
                                            onClick={() => handleSendReminder(s.studentId, s.studentName)} 
                                            className="text-xs py-1 px-2 w-28 text-center"
                                            disabled={isSent}
                                            variant={isSent ? 'secondary' : 'primary'}
                                        >
                                            {isSent ? 'Sent ✓' : 'Send Reminder'}
                                        </Button>
                                    </td>
                                </tr>
                            );
                        })}
                         {studentsWithBalance.length === 0 && (
                            <tr>
                                <td colSpan={5} className="text-center py-8 text-slate-500">No students with outstanding fees.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </Card>
    );
};


const ParentCommunication = () => {
    const [message, setMessage] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    const handleSendBroadcast = () => {
        if (message.trim() === '') return;
        
        console.log("Broadcasting message to all parents:", message);
        
        setMessage('');
        setShowSuccess(true);
        setTimeout(() => {
            setShowSuccess(false);
        }, 2000); 
    };

    return (
        <Card title="Parent Communication">
            <div className="space-y-4">
                <h4 className="font-semibold">Send a Broadcast Message</h4>
                <textarea 
                    className="w-full p-2 border rounded-md" 
                    rows={4} 
                    placeholder="Type your message to all parents..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                />
                <div className="flex items-center space-x-4 h-10">
                    <Button onClick={handleSendBroadcast}>Send Broadcast</Button>
                    {showSuccess && <p className="text-green-600 font-semibold animate-pulse">Message sent successfully!</p>}
                </div>
            </div>
        </Card>
    );
};


interface CredentialsManagementProps {
    users: (User | Teacher | Parent)[];
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
    students: Student[];
    setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
}

const CredentialsManagement: React.FC<CredentialsManagementProps> = ({ users, setUsers, students, setStudents }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({ parentName: '', parentEmail: '', password: 'password123', childId: '' });
    
    const teachers = useMemo(() => users.filter(u => u.role === Role.TEACHER) as Teacher[], [users]);
    const parents = useMemo(() => users.filter(u => u.role === Role.PARENT) as Parent[], [users]);
    const studentsWithoutParents = useMemo(() => {
        const parentedStudentIds = parents.map(p => p.childId);
        return students.filter(s => !parentedStudentIds.includes(s.id));
    }, [students, parents]);
    
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleAddParent = (e: React.FormEvent) => {
        e.preventDefault();
        const parentId = `parent-${Date.now()}`;
        const newParent: Parent = {
            id: parentId,
            name: formData.parentName,
            email: formData.parentEmail,
            password: formData.password,
            role: Role.PARENT,
            childId: formData.childId,
        };
        // Add new parent to the central users list
        setUsers(prev => [...prev, newParent]);

        // Link parentId to the student
        setStudents(prev => prev.map(s => s.id === formData.childId ? { ...s, parentId } : s));
        
        setIsModalOpen(false);
        setFormData({ parentName: '', parentEmail: '', password: 'password123', childId: '' });
    };

    return (
        <div className="space-y-8">
            <Card title="Manage Teacher Credentials">
                <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                    <table className="min-w-full text-left text-sm text-slate-800">
                        <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                            <tr>
                                <th className="px-6 py-3 tracking-wider">Teacher Name</th>
                                <th className="px-6 py-3 tracking-wider">Login Email</th>
                                <th className="px-6 py-3 tracking-wider">Password</th>
                                <th className="px-6 py-3 tracking-wider">Subject</th>
                            </tr>
                        </thead>
                        <tbody>
                            {teachers.map((t, index) => (
                                <tr key={t.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                    <td className="px-6 py-4 font-medium">{t.name}</td>
                                    <td className="px-6 py-4 font-mono">{t.email}</td>
                                    <td className="px-6 py-4 font-mono">{t.password}</td>
                                    <td className="px-6 py-4">{t.subject}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            <Card title="Manage Parent Credentials">
                <div className="flex justify-end mb-4">
                    <Button onClick={() => setIsModalOpen(true)}>Add New Parent</Button>
                </div>
                <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                     <table className="min-w-full text-left text-sm text-slate-800">
                        <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                            <tr>
                                <th className="px-6 py-3 tracking-wider">Student's Name</th>
                                <th className="px-6 py-3 tracking-wider">Father's Name</th>
                                <th className="px-6 py-3 tracking-wider">Parent's Login Email</th>
                                <th className="px-6 py-3 tracking-wider">Parent's Password</th>
                            </tr>
                        </thead>
                        <tbody>
                            {parents.map((p, index) => {
                                const child = students.find(s => s.id === p.childId);
                                return (
                                    <tr key={p.id} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                        <td className="px-6 py-4 font-medium">{child?.name || 'N/A'}</td>
                                        <td className="px-6 py-4">{child?.fatherName || 'N/A'}</td>
                                        <td className="px-6 py-4 font-mono">{p.email}</td>
                                        <td className="px-6 py-4 font-mono">{p.password}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Parent Login">
                <form onSubmit={handleAddParent} className="space-y-4">
                    <Select label="Link to Student" name="childId" value={formData.childId} onChange={handleFormChange} required>
                        <option value="" disabled>Select a student without a parent account</option>
                        {studentsWithoutParents.map(s => <option key={s.id} value={s.id}>{s.name} ({s.fatherName})</option>)}
                    </Select>
                    <Input label="Parent Name" name="parentName" value={formData.parentName} onChange={handleFormChange} required />
                    <Input label="Parent Login Email" name="parentEmail" type="email" value={formData.parentEmail} onChange={handleFormChange} required />
                    <Input label="Parent Password" name="password" type="password" value={formData.password} onChange={handleFormChange} required />
                     <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                        <Button type="submit">Create Parent</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};


interface ProfileManagementProps {
    user: User;
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
}
const ProfileManagement: React.FC<ProfileManagementProps> = ({ user, setUsers }) => {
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
    { name: 'Students', icon: StudentsIcon },
    { name: 'Teachers', icon: TeachersIcon },
    { name: 'Batches', icon: BatchesIcon },
    { name: 'Fees', icon: FeesIcon },
    { name: 'Fee Reminders', icon: BellIcon },
    { name: 'Parents', icon: ParentsIcon },
    { name: 'Credentials', icon: CredentialsIcon },
    { name: 'Profile', icon: ProfileIcon },
];

interface AdminProps {
  user: User;
  onLogout: () => void;
  // All state and setters are passed from App.tsx
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  fees: Fee[];
  setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
  users: (User | Teacher | Parent)[];
  setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
  batches: Batch[];
  setBatches: React.Dispatch<React.SetStateAction<Batch[]>>;
  payments: Payment[];
  setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
  testEvents: TestEvent[];
  setTestEvents: React.Dispatch<React.SetStateAction<TestEvent[]>>;
  tests: Test[];
  setTests: React.Dispatch<React.SetStateAction<Test[]>>;
  attendance: Attendance[];
  handleResetData: () => void;
}

const AdminPortal: React.FC<AdminProps> = ({ 
    user, 
    onLogout, 
    students, setStudents, 
    fees, setFees,
    users, setUsers,
    batches, setBatches,
    payments, setPayments,
    testEvents, setTestEvents,
    tests, setTests,
    attendance,
    handleResetData
}) => {
    const [activeView, setActiveView] = useState('Dashboard');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [studentForReport, setStudentForReport] = useState<Student | null>(null);
    const [selectedTestEvents, setSelectedTestEvents] = useState<string[]>([]);
    const [isTestSelectionModalOpen, setIsTestSelectionModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);

    const teachers = useMemo(() => users.filter(u => u.role === Role.TEACHER) as Teacher[], [users]);
    
    const handleOpenReportGenerator = (student: Student) => {
        const studentTestEventIds = tests.filter(t => t.studentId === student.id).map(t => t.testEventId);
        setStudentForReport(student);
        setSelectedTestEvents(studentTestEventIds);
        setIsTestSelectionModalOpen(true);
    };
    
    const handleTestSelectionChange = (testEventId: string) => {
        setSelectedTestEvents(prev => 
            prev.includes(testEventId) ? prev.filter(id => id !== testEventId) : [...prev, testEventId]
        );
    };

    const generateAndShowReport = () => {
        if (!studentForReport) return;
        setIsTestSelectionModalOpen(false);
        setIsReportModalOpen(true);
    };
    
    const handlePrint = () => {
        window.print();
    };
    
    const ReportModalContent = () => {
        const [rechartsReady, setRechartsReady] = useState(false);

        useEffect(() => {
            if (window.Recharts) {
                setRechartsReady(true);
                return;
            }
            const intervalId = setInterval(() => {
                if (window.Recharts) {
                    setRechartsReady(true);
                    clearInterval(intervalId);
                }
            }, 100);
            return () => clearInterval(intervalId);
        }, []);

        const Recharts = window.Recharts;
        if (!studentForReport) return null;

        const studentAttendance = attendance.filter(a => a.studentId === studentForReport.id);
        const presentCount = studentAttendance.filter(a => a.status === 'Present').length;
        const attendancePercentage = studentAttendance.length > 0 ? (presentCount / studentAttendance.length) * 100 : 0;

        const reportTestData = tests
            .filter(t => t.studentId === studentForReport.id && selectedTestEvents.includes(t.testEventId))
            .map(test => {
                const testEvent = testEvents.find(te => te.id === test.testEventId);
                if (!testEvent) return null;

                const allScoresForTest = tests.filter(t => t.testEventId === testEvent.id);
                const sortedScores = allScoresForTest.sort((a, b) => b.marksObtained - a.marksObtained);
                const rank = sortedScores.findIndex(t => t.studentId === studentForReport.id) + 1;
                
                return {
                    ...testEvent,
                    marksObtained: test.marksObtained,
                    percentage: (test.marksObtained / testEvent.totalMarks) * 100,
                    rank: `${rank} / ${allScoresForTest.length}`
                };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null)
            .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        const chartData = reportTestData.map(d => ({
            name: d.name,
            "Percentage": parseFloat(d.percentage.toFixed(2)),
        }));

        return (
            <>
             <style>{`
                @media print {
                    body * { visibility: hidden; }
                    #printable-report, #printable-report * { visibility: visible; }
                    #printable-report { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
                    .no-print { display: none !important; }
                    @page { size: A4; margin: 20mm; }
                    table, th, td {
                        color: black !important;
                    }
                }
            `}</style>
            <div id="printable-report" className="bg-white p-8 font-sans text-slate-800">
                <header className="text-center border-b-2 pb-4 border-slate-600 flex flex-col items-center">
                    <h1 className="text-4xl font-bold text-indigo-700">APPS Education</h1>
                    <p className="text-lg text-slate-600 mt-1">Student Performance Report</p>
                </header>
                <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 border-b pb-4 text-black">
                    <div><strong>Student Name:</strong> {studentForReport.name}</div>
                    <div><strong>UIN:</strong> {studentForReport.uin}</div>
                    <div><strong>Father's Name:</strong> {studentForReport.fatherName}</div>
                    <div><strong>Academic Year:</strong> {studentForReport.academicYear}</div>
                    <div className="col-span-1 sm:col-span-2"><strong>Batches:</strong> {studentForReport.batchIds.map(id => batches.find(b => b.id === id)?.name).join(', ')}</div>
                    <div className="col-span-1 sm:col-span-2"><strong>Overall Attendance:</strong> <span className="font-bold">{attendancePercentage.toFixed(1)}%</span></div>
                </section>
                <section className="mt-6">
                    <h2 className="text-2xl font-semibold mb-4 text-center text-black">Performance in Selected Tests</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse border border-slate-400">
                            <thead className="bg-slate-200 text-black">
                                <tr>
                                    <th className="p-2 border border-slate-300 font-bold">Test Name</th>
                                    <th className="p-2 border border-slate-300 font-bold">Date</th>
                                    <th className="p-2 border border-slate-300 font-bold">Marks Obtained</th>
                                    <th className="p-2 border border-slate-300 font-bold">Percentage</th>
                                    <th className="p-2 border border-slate-300 font-bold">Batch Rank</th>
                                </tr>
                            </thead>
                            <tbody className="text-black">
                                {reportTestData.map(test => (
                                    <tr key={test.id}>
                                        <td className="p-2 border border-slate-300">{test.name}</td>
                                        <td className="p-2 border border-slate-300">{new Date(test.date).toLocaleDateString()}</td>
                                        <td className="p-2 border border-slate-300">{test.marksObtained} / {test.totalMarks}</td>
                                        <td className="p-2 border border-slate-300 font-bold">{test.percentage.toFixed(2)}%</td>
                                        <td className="p-2 border border-slate-300 font-semibold">{test.rank}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
                <section className="mt-8">
                     <h2 className="text-2xl font-semibold mb-4 text-center text-black">Progress Chart</h2>
                     <div className="w-full h-72">
                        {rechartsReady && Recharts ? (
                            <Recharts.ResponsiveContainer width="100%" height="100%">
                                <Recharts.LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                    <Recharts.CartesianGrid strokeDasharray="3 3" />
                                    <Recharts.XAxis dataKey="name" />
                                    <Recharts.YAxis domain={[0, 100]} />
                                    <Recharts.Tooltip />
                                    <Recharts.Legend />
                                    <Recharts.Line type="monotone" dataKey="Percentage" stroke="#4f46e5" strokeWidth={2} activeDot={{ r: 6 }} />
                                </Recharts.LineChart>
                            </Recharts.ResponsiveContainer>
                        ) : (
                            <div className="flex justify-center items-center h-full"><p className="text-slate-500">Loading Chart...</p></div>
                        )}
                     </div>
                </section>
                 <footer className="text-center text-xs text-slate-500 mt-8 pt-4 border-t">
                    Generated on {new Date().toLocaleString()}
                </footer>
            </div>
            </>
        )
    }

    const renderActiveView = () => {
        switch(activeView) {
            case 'Dashboard':
                return <AdminDashboard students={students} fees={fees} teachers={teachers} batches={batches} testEvents={testEvents} tests={tests} onResetData={handleResetData} />;
            case 'Students':
                return <StudentManagement students={students} setStudents={setStudents} fees={fees} setFees={setFees} batches={batches} payments={payments} setPayments={setPayments} tests={tests} setTests={setTests} onGenerateReport={handleOpenReportGenerator} users={users} setUsers={setUsers} />;
            case 'Teachers':
                return <TeacherManagement users={users} setUsers={setUsers} batches={batches} />;
            case 'Batches':
                return <BatchManagement batches={batches} setBatches={setBatches} students={students} setStudents={setStudents} users={users} setUsers={setUsers} testEvents={testEvents} setTestEvents={setTestEvents} tests={tests} setTests={setTests} />;
            case 'Fees':
                return <FeesManagement fees={fees} setFees={setFees} students={students} payments={payments} setPayments={setPayments} />;
            case 'Fee Reminders':
                return <FeeReminders fees={fees} students={students} users={users} />;
            case 'Parents':
                return <ParentCommunication />;
             case 'Credentials':
                return <CredentialsManagement users={users} setUsers={setUsers} students={students} setStudents={setStudents} />;
            case 'Profile':
                return <ProfileManagement user={user} setUsers={setUsers} />;
            default:
                return <AdminDashboard students={students} fees={fees} teachers={teachers} batches={batches} testEvents={testEvents} tests={tests} onResetData={handleResetData}/>;
        }
    }

    return (
        <div className="relative min-h-screen bg-slate-100 lg:flex">
             {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" />}
            
            <aside className={`fixed inset-y-0 left-0 w-64 bg-slate-800 text-white flex flex-col transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static transition-transform duration-300 ease-in-out z-50`}>
                <div className="p-4 border-b border-slate-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold">APPS Admin</h2>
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
                    {renderActiveView()}
                </div>
            </main>
            
             <Modal isOpen={isTestSelectionModalOpen} onClose={() => setIsTestSelectionModalOpen(false)} title={`Select Tests for ${studentForReport?.name}`}>
                <div className="space-y-2 max-h-80 overflow-y-auto p-2 border rounded-md">
                    {tests.filter(t => t.studentId === studentForReport?.id).map(test => {
                        const testEvent = testEvents.find(te => te.id === test.testEventId);
                        if (!testEvent) return null;
                        return (
                            <label key={test.id} className="flex items-center space-x-3 p-2 rounded hover:bg-slate-100">
                                <input
                                    type="checkbox"
                                    checked={selectedTestEvents.includes(testEvent.id)}
                                    onChange={() => handleTestSelectionChange(testEvent.id)}
                                    className="h-5 w-5 rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="text-slate-800">{testEvent.name} ({new Date(testEvent.date).toLocaleDateString()})</span>
                            </label>
                        )
                    })}
                </div>
                <div className="flex justify-end space-x-2 pt-6">
                    <Button variant="secondary" onClick={() => setIsTestSelectionModalOpen(false)}>Cancel</Button>
                    <Button onClick={generateAndShowReport}>Generate & View Report</Button>
                </div>
            </Modal>

            {isReportModalOpen && (
                 <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex justify-center items-center p-4">
                    <div className="bg-slate-100 rounded-lg shadow-xl w-full max-w-4xl h-[95vh] flex flex-col">
                        <header className="p-4 border-b flex justify-between items-center no-print">
                            <h2 className="text-xl font-semibold">Student Performance Report</h2>
                            <div className="space-x-2">
                                <Button variant="secondary" onClick={handlePrint} className="flex items-center space-x-2">
                                    <PrintIcon />
                                    <span>Print Report</span>
                                </Button>
                                <button onClick={() => setIsReportModalOpen(false)} className="text-slate-500 hover:text-slate-800 text-2xl font-bold">&times;</button>
                            </div>
                        </header>
                        <div className="p-2 flex-1 overflow-y-auto">
                            <ReportModalContent />
                        </div>
                    </div>
                </div>
            )}
            <footer className="absolute bottom-0 left-0 right-0 bg-slate-800 text-white text-center p-2 text-xs">
                Exclusively build by 'APPS Education', Contact: 9960690690
            </footer>
        </div>
    );
};

export default AdminPortal;