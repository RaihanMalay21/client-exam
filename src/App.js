import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./home";
import LecturerDashboard from "./dashboardLecturer";
import ExamTakingComponent from "./exam";
import ExamSystemHome from "./home";
import AppExam from "./exam";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<ExamSystemHome />} />
        <Route path="/exam" element={<ExamTakingComponent/>}/>
        <Route path="/dashboard" element={<LecturerDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
