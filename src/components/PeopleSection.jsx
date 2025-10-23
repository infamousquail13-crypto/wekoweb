// PeopleSection.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PeopleSection = ({ classId }) => {
  const [people, setPeople] = useState({ teacher: null, students: [] });

  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const response = await axios.get(`/api/class/${classId}/people`);
        setPeople(response.data);
      } catch (err) {
        console.error('Error fetching people:', err);
      }
    };

    fetchPeople();
  }, [classId]);

  return (
    <div>
      <h3>People</h3>
      {people.teacher && <h4>Teacher: {people.teacher.name}</h4>}
      <h4>Students:</h4>
      <ul>
        {people.students.map((student) => (
          <li key={student._id}>{student.name}</li>
        ))}
      </ul>
    </div>
  );
};

export default PeopleSection;
