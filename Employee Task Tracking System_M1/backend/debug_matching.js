const mongoose = require('mongoose');
const Task = require('./models/Task');
const User = require('./models/User');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    const tasks = await Task.find({});
    const users = await User.find({});
    console.log("USERS:");
    users.forEach(u => console.log(`[${u.role}] ID: ${u._id}, name: ${u.name}`));
    console.log("TASKS:");
    tasks.forEach(t => {
      console.log(`Title: ${t.title}, AssigneeId string: '${t.assigneeId}'`);
    });

    const emp = users.find(u => u.role === 'employee');
    if (emp) {
      console.log(`\nTesting manual query: Task.find({ assigneeId: '${emp._id}' }) ...`);
      const matched = await Task.find({ assigneeId: String(emp._id) });
      console.log(`Matched: ${matched.length}`);
      
      console.log(`Testing query with pure string: Task.find({ assigneeId: '${emp._id.toString()}' })`);
      const matched2 = await Task.find({ assigneeId: emp._id.toString() });
      console.log(`Matched: ${matched2.length}`);
    }

    process.exit(0);
  });
