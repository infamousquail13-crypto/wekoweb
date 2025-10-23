// controllers/invitationController.js
const Invitation = require("../models/Invitation");
const Class = require("../models/Class");
const User = require("../models/User");

// -------------------------------
// Respond to invitation (accept/decline)
// -------------------------------
exports.respondToInvitation = async (req, res) => {
  try {
    const { inviteId, action } = req.body;
    const userId = req.user.id;

    console.log("📤 Responding with:", req.body);
    console.log("🔍 Action type:", typeof action, "Value:", action);

    const invitation = await Invitation.findById(inviteId);
    if (!invitation)
      return res.status(404).json({ message: "Invitation not found" });

    // ✅ Check if invitation is still pending
    if (invitation.status !== "pending") {
      return res.status(400).json({ 
        message: `This invitation has already been ${invitation.status}.`,
        status: invitation.status 
      });
    }

    // ✅ Ensure the logged-in user is the recipient
    if (invitation.recipient.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized for this invitation" });
    }

    const cls = await Class.findById(invitation.class);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    if (action === "accept") {
      console.log("🔍 DEBUG - userId:", userId);
      console.log("🔍 DEBUG - invitation.role:", invitation.role);
      console.log("🔍 DEBUG - cls.teacher:", cls.teacher);
      console.log("🔍 DEBUG - cls.teachers BEFORE:", cls.teachers);
      console.log("🔍 DEBUG - cls.students BEFORE:", cls.students);

      // Add user to the class based on role
      if (invitation.role === "student") {
        const studentExists = cls.students.some(s => s.toString() === userId.toString());
        
        if (!studentExists) {
          cls.students.push(userId);
          console.log("✅ Added student:", userId);
        } else {
          console.log("⚠️ Student already in class");
        }
    
        await User.findByIdAndUpdate(userId, {
          $addToSet: { joinedClasses: cls._id },
        });
      } else if (invitation.role === "teacher") {
        const isMainTeacher = cls.teacher.toString() === userId.toString();
        const isAlreadyCoTeacher = cls.teachers.some(t => t.toString() === userId.toString());
        
        console.log("🔍 DEBUG - isMainTeacher:", isMainTeacher);
        console.log("🔍 DEBUG - isAlreadyCoTeacher:", isAlreadyCoTeacher);
        
        if (!isMainTeacher && !isAlreadyCoTeacher) {
          cls.teachers.push(userId);
          console.log("✅ Added co-teacher:", userId);
          console.log("🔍 DEBUG - cls.teachers AFTER push:", cls.teachers);
        } else {
          console.log("⚠️ User is already main teacher or co-teacher");
        }
    
        await User.findByIdAndUpdate(userId, {
          $addToSet: { teachingClasses: cls._id },
        });
      }
    
      await cls.save();
      console.log("💾 Class saved successfully");
      console.log("🔍 DEBUG - cls.teachers AFTER save:", cls.teachers);
      console.log("🔍 DEBUG - cls.students AFTER save:", cls.students);
    
      invitation.status = "accepted";
      await invitation.save();
    
      await cls.populate('teacher', 'fullName email profileImage');
      await cls.populate('teachers', 'fullName email profileImage');
      await cls.populate('students', 'fullName email profileImage');
    
      return res.status(200).json({
        success: true,
        message: `Invitation accepted. You joined the class "${cls.name}".`,
        class: {
          _id: cls._id,
          name: cls.name,
          teacher: cls.teacher,
          teachers: cls.teachers,
          students: cls.students,
        },
      });
  
    } else if (action === "decline" || action === "reject") {
      invitation.status = "rejected";
      await invitation.save();

      console.log("✅ Invitation declined successfully");

      return res.status(200).json({
        success: true,
        message: "Invitation declined.",
      });
    } else {
      console.log("❌ Invalid action received:", action);
      return res.status(400).json({ message: `Invalid action: '${action}'. Use 'accept' or 'decline'` });
    }
  } catch (error) {
    console.error("❌ Error responding to invitation:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Rest of your exports remain the same...
exports.getInvitations = async (req, res) => {
  try {
    const invitations = await Invitation.find({
      recipient: req.user.id,
      status: "pending",
    })
      .populate("class", "name")
      .populate("sender", "fullName email");

    const data = invitations.map((inv) => ({
      _id: inv._id,
      class: inv.class,
      sender: inv.sender,
      role: inv.role,
      status: inv.status,
    }));

    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Error fetching invitations:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.sendInvitation = async (req, res) => {
  try {
    const { email, role, classId } = req.body;
    const userId = req.user.id;

    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    const isTeacher =
      cls.teacher.toString() === userId || cls.teachers.includes(userId);
    if (!isTeacher) {
      return res.status(403).json({
        message: "Only the teacher or co-teachers can send invitations.",
      });
    }

    const recipient = await User.findOne({ email });
    if (!recipient) {
      return res.status(404).json({ message: "Recipient not found." });
    }

    if (role === "student" && cls.students.includes(recipient._id)) {
      return res.status(400).json({ message: "This user is already a student in this class." });
    }
    
    if (role === "teacher") {
      const isMainTeacher = cls.teacher.toString() === recipient._id.toString();
      const isAlreadyCoTeacher = cls.teachers.some(t => t.toString() === recipient._id.toString());
      
      if (isMainTeacher || isAlreadyCoTeacher) {
        return res.status(400).json({ message: "This user is already a teacher in this class." });
      }
    }

    const existingInvite = await Invitation.findOne({
      class: classId,
      recipient: recipient._id,
      status: "pending",
    });
    if (existingInvite) {
      return res
        .status(400)
        .json({ message: "This user already has a pending invitation." });
    }

    const invitation = await Invitation.create({
      class: classId,
      sender: userId,
      recipient: recipient._id,
      role,
      status: "pending",
    });

    await invitation.populate("class", "name").populate("sender", "fullName email");

    res.status(200).json({
      success: true,
      message: `Invitation sent to ${recipient.fullName} as ${role}.`,
      invitation,
    });
  } catch (err) {
    console.error("❌ Error sending invitation:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
