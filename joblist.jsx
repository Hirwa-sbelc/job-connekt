import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import JobItem from './JobItem';
import axios from 'axios';

const JobList = () => {
  const { user } = useContext(AuthContext);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await axios.get('/api/jobs');
        setJobs(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchJobs();
  }, []);

  const handleApply = async (jobId) => {
    try {
      await axios.post('/api/applications', { jobId, userId: user.id });
      alert('Application submitted!');
    } catch (err) {
      console.error(err);
      alert('Failed to apply');
    }
  };

  if (loading) return <div>Loading jobs...</div>;

  return (
    <div className="space-y-4">
      {jobs.map(job => (
        <JobItem 
          key={job.id} 
          job={job} 
          onApply={() => handleApply(job.id)}
          canApply={user && user.role === 'user'}
        />
      ))}
    </div>
  );
};

export default JobList;