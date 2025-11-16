import React, { useState, useMemo, useEffect } from 'react';
declare const window: any;

import { GoogleGenAI } from "@google/genai";
import { Parent, Student, Fee, Test, Attendance, TestEvent, Batch, User, Teacher } from '../types';
import { Card, Button, Input } from '../components/UI';
import { DashboardIcon, CommunicationIcon, ProfileIcon, TrendingUpIcon, SparklesIcon, MenuIcon, XIcon } from '../components/Icons';

const getTodayMonthDay = () => new Date().toISOString().substring(5, 10);

interface ParentSubComponentProps {
    parent: Parent;
    students: Student[];
    tests: Test[];
    testEvents: TestEvent[];
    attendance: Attendance[];
    batches: Batch[];
    fees: Fee[];
    users: (User|Teacher|Parent)[];
    setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
}

const ParentDashboard: React.FC<ParentSubComponentProps> = ({ parent, students, fees, tests, attendance, testEvents }) => {
    const [chartReady, setChartReady] = useState(!!window.Recharts);

    useEffect(() => {
        if (chartReady) return;
        const interval = setInterval(() => {
            if (window.Recharts) {
                setChartReady(true);
                clearInterval(interval);
            }
        }, 100);
        return () => clearInterval(interval);
    }, [chartReady]);
    
    const child = students.find(s => s.id === parent.childId);
    const childFee = fees.find(f => f.studentId === parent.childId);
    const childTests = tests.filter(t => t.studentId === parent.childId);
    const childAttendance = attendance.filter(a => a.studentId === parent.childId);

    const performanceMetrics = useMemo(() => {
        const totalAttendance = childAttendance.length;
        const presentDays = childAttendance.filter(a => a.status === 'Present').length;
        const attendancePercentage = totalAttendance > 0 ? (presentDays / totalAttendance) * 100 : 0;

        let totalPercentage = 0;
        childTests.forEach(test => {
            const testEvent = testEvents.find(te => te.id === test.testEventId);
            if (testEvent && testEvent.totalMarks > 0) {
                totalPercentage += (test.marksObtained / testEvent.totalMarks) * 100;
            }
        });
        const averageScore = childTests.length > 0 ? totalPercentage / childTests.length : 0;
        
        return {
            attendance: attendancePercentage.toFixed(1),
            averageScore: averageScore.toFixed(2),
            pendingFees: childFee?.balance || 0,
        };
    }, [childAttendance, childTests, childFee, testEvents]);

    const chartData = useMemo(() => {
        return childTests.map(test => {
            const testEvent = testEvents.find(te => te.id === test.testEventId);
            if (!testEvent) return null;

            const allScoresForTest = tests.filter(t => t.testEventId === testEvent.id);
            const totalClassScore = allScoresForTest.reduce((sum, t) => sum + t.marksObtained, 0);
            const classAverage = allScoresForTest.length > 0 ? (totalClassScore / allScoresForTest.length) : 0;
            
            const studentPercentage = (test.marksObtained / testEvent.totalMarks) * 100;
            const classAveragePercentage = (classAverage / testEvent.totalMarks) * 100;
            
            return {
                name: testEvent.name,
                "Your Score": parseFloat(studentPercentage.toFixed(2)),
                "Class Average": parseFloat(classAveragePercentage.toFixed(2)),
            };
        }).filter((item): item is NonNullable<typeof item> => item !== null).sort((a,b) => {
            const aEvent = testEvents.find(te => te.name === a.name);
            const bEvent = testEvents.find(te => te.name === b.name);
            if (!aEvent || !bEvent) return 0;
            return new Date(aEvent.date).getTime() - new Date(bEvent.date).getTime();
        });
    }, [childTests, testEvents, tests]);

    if (!child) return <Card title="Error"><p>Could not find child data.</p></Card>;
    
    const Recharts = window.Recharts;

    return (
        <div className="space-y-6">
            <Card>
                <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
                    <img src={child.profilePicture} alt={child.name} className="w-24 h-24 rounded-full object-cover ring-4 ring-indigo-200"/>
                    <div>
                        <h2 className="text-3xl font-bold text-slate-800 text-center sm:text-left">{child.name}</h2>
                        <p className="text-slate-600 text-center sm:text-left">Student at APPS Education</p>
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card title="Overall Attendance" className="text-center">
                    <p className="text-5xl font-bold text-green-600">{performanceMetrics.attendance}%</p>
                </Card>
                 <Card title="Average Test Score" className="text-center">
                    <p className="text-5xl font-bold text-sky-600">{performanceMetrics.averageScore}%</p>
                </Card>
                 <Card title="Pending Fees" className="text-center">
                    <p className={`text-5xl font-bold ${performanceMetrics.pendingFees > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                        ₹{performanceMetrics.pendingFees.toLocaleString()}
                    </p>
                </Card>
            </div>
            
            <Card title="Test Performance Trend">
                 {chartReady && Recharts ? (
                    <Recharts.ResponsiveContainer width="100%" height={350}>
                        <Recharts.LineChart data={chartData}>
                            <Recharts.CartesianGrid strokeDasharray="3 3" />
                            <Recharts.XAxis dataKey="name" angle={-10} textAnchor="end" height={60} />
                            <Recharts.YAxis domain={[0, 100]} label={{ value: 'Percentage (%)', angle: -90, position: 'insideLeft' }}/>
                            <Recharts.Tooltip />
                            <Recharts.Legend />
                            <Recharts.Line type="monotone" dataKey="Your Score" stroke="#3b82f6" strokeWidth={3} activeDot={{ r: 8 }} />
                            <Recharts.Line type="monotone" dataKey="Class Average" stroke="#6b7280" strokeWidth={2} strokeDasharray="5 5" />
                        </Recharts.LineChart>
                    </Recharts.ResponsiveContainer>
                 ) : (
                    <div className="flex justify-center items-center h-[350px]">
                        <p className="text-slate-500">Loading Chart...</p>
                    </div>
                 )}
            </Card>
        </div>
    );
};

const ProgressReport: React.FC<ParentSubComponentProps> = ({ parent, tests, testEvents, attendance }) => {
    const childId = parent.childId;
    const [aiSummary, setAiSummary] = useState('');
    const [isLoadingAi, setIsLoadingAi] = useState(false);

    const testReportData = useMemo(() => {
        return tests
            .filter(t => t.studentId === childId)
            .map(test => {
                const testEvent = testEvents.find(te => te.id === test.testEventId);
                if (!testEvent) return null;

                const allScoresForTest = tests.filter(t => t.testEventId === testEvent.id);
                const totalClassScore = allScoresForTest.reduce((sum, t) => sum + t.marksObtained, 0);
                const classAverage = allScoresForTest.length > 0 ? (totalClassScore / allScoresForTest.length) : 0;
                
                const sortedScores = allScoresForTest.sort((a, b) => b.marksObtained - a.marksObtained);
                const rank = sortedScores.findIndex(t => t.studentId === childId) + 1;

                return {
                    testName: testEvent.name,
                    date: testEvent.date,
                    marks: `${test.marksObtained} / ${testEvent.totalMarks}`,
                    percentage: ((test.marksObtained / testEvent.totalMarks) * 100).toFixed(2),
                    classAverage: ((classAverage / testEvent.totalMarks) * 100).toFixed(2),
                    rank: `${rank} / ${allScoresForTest.length}`,
                };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null)
            .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [childId, tests, testEvents]);

    const attendanceHistory = useMemo(() => {
        return attendance
            .filter(a => a.studentId === childId)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [childId, attendance]);

    const handleGetAiAnalysis = async () => {
        setIsLoadingAi(true);
        setAiSummary('');

        const prompt = `
            Act as an encouraging and insightful educational advisor for a parent.
            Analyze the following academic data for a student and provide a brief, positive summary (around 3-4 sentences).
            Focus on strengths and mention areas for improvement in a constructive way. Do not use markdown.

            Here is the student's test performance history:
            ${testReportData.map(t => `- ${t.testName}: ${t.percentage}% (Rank: ${t.rank})`).join('\n')}

            Here is the student's recent attendance record:
            - Total Days Tracked: ${attendanceHistory.length}
            - Days Present: ${attendanceHistory.filter(a => a.status === 'Present').length}
            - Days Absent: ${attendanceHistory.filter(a => a.status === 'Absent').length}

            Please provide a helpful summary for the parent.
        `;

        try {
            const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            setAiSummary(response.text);
        } catch (error) {
            console.error("AI analysis failed:", error);
            setAiSummary("Sorry, we couldn't generate an analysis at this time. Please try again later.");
        } finally {
            setIsLoadingAi(false);
        }
    };

    return (
        <div className="space-y-8">
            <Card title="AI Performance Summary">
                <div className="flex flex-col items-center space-y-4">
                    <p className="text-center text-slate-600">Get a personalized summary of your child's performance and progress powered by AI.</p>
                    <Button onClick={handleGetAiAnalysis} disabled={isLoadingAi} className="flex items-center space-x-2">
                        <SparklesIcon />
                        <span>{isLoadingAi ? 'Analyzing...' : 'Get AI Performance Analysis'}</span>
                    </Button>
                    {isLoadingAi && <p className="text-center text-slate-500 animate-pulse">Generating insights...</p>}
                    {aiSummary && (
                        <div className="p-4 bg-indigo-50 rounded-lg w-full mt-4 border border-indigo-200">
                             <p className="text-slate-800 whitespace-pre-wrap">{aiSummary}</p>
                        </div>
                    )}
                </div>
            </Card>

            <Card title="Detailed Test Report">
                <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200">
                    <table className="min-w-full text-left text-sm text-slate-800">
                        <thead className="text-xs text-white uppercase bg-slate-700 font-bold">
                            <tr>
                                <th className="px-6 py-3 tracking-wider">Test Name</th>
                                <th className="px-6 py-3 tracking-wider">Date</th>
                                <th className="px-6 py-3 tracking-wider">Marks</th>
                                <th className="px-6 py-3 tracking-wider">Percentage</th>
                                <th className="px-6 py-3 tracking-wider">Class Avg.</th>
                                <th className="px-6 py-3 tracking-wider">Rank</th>
                            </tr>
                        </thead>
                        <tbody>
                            {testReportData.map((row, index) => (
                                <tr key={index} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50`}>
                                    <td className="px-6 py-4 font-medium">{row.testName}</td>
                                    <td className="px-6 py-4">{new Date(row.date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">{row.marks}</td>
                                    <td className="px-6 py-4 font-bold text-indigo-600">{row.percentage}%</td>
                                    <td className="px-6 py-4">{row.classAverage}%</td>
                                    <td className="px-6 py-4 font-semibold">{row.rank}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Card title="Complete Attendance History">
                 <div className="overflow-x-auto rounded-lg shadow-md border border-slate-200 max-h-96">
                    <table className="w-full text-left text-sm text-slate-800">
                        <thead className="text-xs text-white uppercase bg-slate-700 font-bold sticky top-0">
                            <tr>
                                <th className="px-6 py-3 tracking-wider">Date</th>
                                <th className="px-6 py-3 tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {attendanceHistory.map((row, index) => (
                                <tr key={index} className={`border-b border-slate-200 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}>
                                    <td className="px-6 py-4">{new Date(row.date).toLocaleDateString()}</td>
                                    <td className={`px-6 py-4 font-medium ${row.status === 'Present' ? 'text-green-600' : 'text-red-600'}`}>{row.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

const ParentCommunication: React.FC<ParentSubComponentProps> = () => {
    const [message, setMessage] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    const handleSendMessage = () => {
        if (message.trim() === '') return;
        console.log("Parent sent message:", message);
        setMessage('');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
    };

    return (
        <Card title="Communicate with Teacher">
            <div className="space-y-4">
                <div className="h-64 border rounded-md p-2 overflow-y-auto bg-slate-50">
                    <div className="text-left mb-2"><span className="bg-slate-200 px-3 py-1 rounded-lg">Hi, wanted to check on Rohan's progress.</span></div>
                    <div className="text-right mb-2"><span className="bg-indigo-500 text-white px-3 py-1 rounded-lg">He is doing great! His last test score was excellent.</span></div>
                </div>
                <textarea 
                    className="w-full p-2 border rounded-md" 
                    rows={3} 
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

const StudentProfile: React.FC<ParentSubComponentProps> = ({ parent, students }) => {
    const child = students.find(s => s.id === parent.childId);
    
    return (
        <Card title="Student Profile">
             {child && <div className="flex flex-col items-center space-y-4">
                <img src={child.profilePicture} alt={child.name} className="w-32 h-32 rounded-full object-cover ring-4 ring-indigo-300"/>
                <input type="file" className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"/>
                <Button>Update Profile Picture</Button>
            </div>}
        </Card>
    );
};

const AccountManagement: React.FC<ParentSubComponentProps> = ({ parent, setUsers }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (parent.password !== currentPassword) {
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
            u.id === parent.id ? { ...u, password: newPassword } : u
        ));
        
        setSuccess('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setSuccess(''), 3000);
    };

    return (
        <Card title="Manage Your Account" className="max-w-2xl mx-auto">
            <div className="space-y-4 mb-8 p-4 border rounded-md bg-slate-50">
                <p><strong>Name:</strong> {parent.name}</p>
                <p><strong>Email:</strong> {parent.email}</p>
                <p><strong>Role:</strong> {parent.role}</p>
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
}


const navItems: { name: string; icon: React.FC; component: React.FC<ParentSubComponentProps> }[] = [
    { name: 'Dashboard', icon: DashboardIcon, component: ParentDashboard },
    { name: 'Progress Report', icon: TrendingUpIcon, component: ProgressReport },
    { name: 'Communication', icon: CommunicationIcon, component: ParentCommunication },
    { name: 'Student Profile', icon: TrendingUpIcon, component: StudentProfile },
    { name: 'My Account', icon: ProfileIcon, component: AccountManagement },
];

interface ParentProps {
  user: Parent;
  onLogout: () => void;
  // All state passed from App.tsx
  students: Student[];
  setStudents:  React.Dispatch<React.SetStateAction<Student[]>>;
  fees: Fee[];
  setFees: React.Dispatch<React.SetStateAction<Fee[]>>;
  batches: Batch[];
  setBatches: React.Dispatch<React.SetStateAction<Batch[]>>;
  attendance: Attendance[];
  setAttendance: React.Dispatch<React.SetStateAction<Attendance[]>>;
  testEvents: TestEvent[];
  setTestEvents: React.Dispatch<React.SetStateAction<TestEvent[]>>;
  tests: Test[];
  setTests: React.Dispatch<React.SetStateAction<Test[]>>;
  users: (User|Teacher|Parent)[];
  setUsers: React.Dispatch<React.SetStateAction<(User | Teacher | Parent)[]>>;
}

const ParentPortal: React.FC<ParentProps> = ({ user, onLogout, students, ...props }) => {
    const [activeView, setActiveView] = useState('Dashboard');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const child = students.find(s => s.id === user.childId);
    const isBirthday = child?.birthday.substring(5) === getTodayMonthDay();

    const ActiveComponent = navItems.find(item => item.name === activeView)?.component || ParentDashboard;

    return (
        <div className="relative min-h-screen bg-slate-100 lg:flex">
             {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" />}
            
            <aside className={`fixed inset-y-0 left-0 w-64 bg-slate-800 text-white flex flex-col transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static transition-transform duration-300 ease-in-out z-50`}>
                <div className="p-4 border-b border-slate-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold">APPS Parent</h2>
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
                    {isBirthday && child && (
                        <div className="mb-6 p-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-lg shadow-lg text-center">
                            <h3 className="text-2xl font-bold">Happy Birthday, {child.name}!</h3>
                            <p>APPS Education wishes you a wonderful day!</p>
                        </div>
                    )}
                    <ActiveComponent parent={user} students={students} {...props} />
                </div>
            </main>
            <footer className="absolute bottom-0 left-0 right-0 bg-slate-800 text-white text-center p-2 text-xs">
                Exclusively build by 'APPS Education', Contact: 9960690690
            </footer>
        </div>
    );
};

export default ParentPortal;