// routes/invitationRoutes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const Invitation = require("../models/Invitation");
const Class = require("../models/Class");
const User = require("../models/User");

// ✅ Send an invitation
router.post("/send", authMiddleware, async (req, res) => {
  try {
    const { classId, email, role } = req.body;

    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    // ✅ Only teacher or co-teacher of the class can send invites
    const isMainTeacher = cls.teacher.toString() === req.user.id.toString();
    const isCoTeacher = cls.teachers.some(t => t.toString() === req.user.id.toString());
    
    if (!isMainTeacher && !isCoTeacher) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const recipient = await User.findOne({ email });
    if (!recipient) return res.status(404).json({ message: "User not found" });

    const existingInvite = await Invitation.findOne({
      class: classId,
      recipient: recipient._id,
      status: "pending",
    });

    if (existingInvite) {
      return res.status(400).json({ message: "Invite already sent" });
    }

    const invite = new Invitation({
      class: classId,
      sender: req.user.id,
      recipient: recipient._id,
      role,
    });

    await invite.save();
    res.json({ message: "Invitation sent successfully" });
  } catch (err) {
    console.error("Error sending invitation:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Get all invitations for the logged-in user
router.get("/", authMiddleware, async (req, res) => {
  try {
    const invites = await Invitation.find({ 
      recipient: req.user.id,
      status: "pending"  // ✅ Only fetch pending invitations
    })
      .populate("class", "name")
      .populate("sender", "fullName email");

    res.json(invites);
  } catch (err) {
    console.error("Error fetching invites:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Respond to an invitation (accept/decline)
router.post("/respond", authMiddleware, async (req, res) => {
  try {
    const { inviteId, action } = req.body;
    const userId = req.user.id;

    console.log("📤 Incoming response body:", req.body);

    const invitation = await Invitation.findById(inviteId)
      .populate("class")
      .populate("sender")
      .populate("recipient");

    if (!invitation) {
      return res.status(404).json({ message: "Invitation not found" });
    }

    console.log("✅ Found invitation with status:", invitation.status);

    // ✅ Check if already processed
    if (invitation.status !== "pending") {
      return res.status(400).json({ 
        message: `This invitation has already been ${invitation.status}.`,
        status: invitation.status 
      });
    }

    // ✅ Check authorization
    if (invitation.recipient._id.toString() !== userId.toString()) {
      console.log("❌ Not authorized:", userId);
      return res.status(403).json({ message: "Not authorized to respond" });
    }

    // ✅ FIXED: Accept both "accept" and "decline" actions
    if (action === "accept") {
      invitation.status = "accepted";
      await invitation.save();

      const classData = await Class.findById(invitation.class._id);
      if (!classData) {
        return res.status(404).json({ message: "Class not found" });
      }

      // ✅ Add the recipient to the class based on role
      if (invitation.role === "teacher") {
        const isMainTeacher = classData.teacher.toString() === userId.toString();
        const isAlreadyCoTeacher = classData.teachers.some(t => t.toString() === userId.toString());
        
        if (!isMainTeacher && !isAlreadyCoTeacher) {
          classData.teachers.push(userId);
          console.log(`✅ Co-teacher added to class ${classData.name}`);
        }

        // Update user's teaching classes
        await User.findByIdAndUpdate(userId, {
          $addToSet: { teachingClasses: classData._id },
        });
      } else if (invitation.role === "student") {
        if (!classData.students.includes(userId)) {
          classData.students.push(userId);
          console.log(`✅ Student added to class ${classData.name}`);
        }

        // Update user's joined classes
        await User.findByIdAndUpdate(userId, {
          $addToSet: { joinedClasses: classData._id },
        });
      }

      await classData.save();

      return res.json({ 
        message: "Invitation accepted successfully",
        class: classData 
      });
    } else if (action === "decline" || action === "reject") {
      // ✅ FIXED: Accept both "decline" and "reject"
      invitation.status = "rejected";
      await invitation.save();
      console.log("✅ Invitation declined successfully");
      return res.json({ message: "Invitation declined successfully" });
    } else {
      console.log("❌ Invalid action:", action);
      return res.status(400).json({ message: `Invalid action: '${action}'. Use 'accept' or 'decline'` });
    }
  } catch (error) {
    console.error("💥 Error responding to invitation:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;