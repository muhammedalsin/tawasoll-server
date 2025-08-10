const express = require("express");
const router = express.Router();
const { auth, upload } = require("../utils/index");
const { check, validationResult } = require("express-validator");
const Profile = require("../models/Profile.js");
const User = require("../models/User.js");
const Post = require("../models/Post.js");
const normalizeUrl = require("normalize-url");

/*
  All routes below are prefixed with /api/profiles
*/

// @route   POST /api/profiles
// @desc    Create or update user profile
// @access  Private
router.post(
  "/",
  auth,
  check("status", "Status is required").notEmpty(),
  check("skills", "Skills are required").notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      website,
      skills,
      youtube,
      x,
      instagram,
      linkedin,
      facebook,
      github,
      ...rest
    } = req.body;

    const profile = {
      user: req.user.id,
      website:
        website && website !== ""
          ? normalizeUrl(website, { forceHttps: true })
          : "",
      skills: Array.isArray(skills)
        ? skills
        : skills.split(",").map((skill) => skill.trim()),
      ...rest,
    };

    const socialFields = { youtube, x, instagram, linkedin, facebook, github };

    for (let key in socialFields) {
      const value = socialFields[key];
      if (value && value !== "") {
        socialFields[key] = normalizeUrl(value, { forceHttps: true });
      }
    }

    profile.social = socialFields;

    try {
      let profileObject = await Profile.findOneAndUpdate(
        { user: req.user.id },
        { $set: profile },
        { new: true, upsert: true }
      );
      return res.json(profileObject);
    } catch (error) {
      console.error(error.message);
      return res.status(500).send(error.message);
    }
  }
);

// @route   GET /api/profiles/me
// @desc    Get current user's profile
// @access  Private
router.get("/me", auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id }).populate(
      "user",
      ["name"]
    );

    if (!profile) {
      return res.status(400).json({ msg: "There is no profile for this user" });
    }

    res.json(profile);
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message);
  }
});

// @route   GET /api/profiles
// @desc    Get all profiles
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const profiles = await Profile.find().populate("user", ["name"]);
    res.json(profiles);
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message);
  }
});

// @route   GET /api/profiles/user/:user_id
// @desc    Get profile by user ID
// @access  Private
router.get("/user/:user_id", auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({
      user: req.params.user_id,
    }).populate("user", ["name"]);

    if (!profile) {
      return res
        .status(400)
        .json({ msg: "There is no profile for the given user" });
    }

    res.json(profile);
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message);
  }
});

// @route   DELETE /api/profiles
// @desc    Delete user, profile & posts
// @access  Private
router.delete("/", auth, async (req, res) => {
  try {
    await Promise.all([
      Post.deleteMany({ user: req.user.id }),
      Profile.findOneAndDelete({ user: req.user.id }),
      User.findOneAndDelete({ _id: req.user.id }),
    ]);

    res.json({ msg: "User and related data deleted successfully" });
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message);
  }
});

// @route   POST /api/profiles/upload
// @desc    Upload profile image
// @access  Private
router.post("/upload", auth, (req, res) => {

  try {
    upload(req, res, async (err) => {
      if (err) {
        res.status(500).send(`Server error: ${err}`);
      } else {
        try {
          res.status(200).send(req.user.id);
        } catch (error) {
          console.log(error.message);
        }
      }
    });
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message);
  }
});

// @route   PUT /api/profiles/experience
// @desc    Add experience to profile
// @access  Private
router.put(
  "/experience",
  auth,
  check("title", "Title is required").notEmpty(),
  check("company", "Company is required").notEmpty(),
  check("from", "From date is required")
    .notEmpty()
    .custom((value, { req }) => {
      return req.body.to ? value < req.body.to : true;
    }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const profile = await Profile.findOne({ user: req.user.id });
      profile.experience.unshift(req.body);
      await profile.save();
      return res.json(profile);
    } catch (error) {
      console.error(error.message);
      return res.status(500).send(error.message);
    }
  }
);

// @route   DELETE /api/profiles/experience/:exp_id
// @desc    Delete experience from profile
// @access  Private
router.delete("/experience/:exp_id", auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id });

    profile.experience = profile.experience.filter(
      (exp) => exp._id.toString() !== req.params.exp_id
    );

    await profile.save();
    return res.json(profile);
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message); // ✅ تصحيح nest إلى res
  }
});

// @route   PUT /api/profiles/education
// @desc    Add education to profile
// @access  Private
router.put(
  "/education",
  auth,
  check("school", "School is required").notEmpty(),
  check("degree", "Degree is required").notEmpty(),
  check("fieldofstudy", "Field of study is required").notEmpty(),
  check("from", "From date is required")
    .notEmpty()
    .custom((value, { req }) => {
      return req.body.to ? value < req.body.to : true;
    }),
  async (req, res) => {
    console.log("Received body:", req.body);
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const profile = await Profile.findOne({ user: req.user.id });
      if (!profile) {
        return res.status(404).json({ msg: "Profile not found" });
      }

      profile.education.unshift(req.body);
      await profile.save();
      return res.json(profile);
    } catch (error) {
      console.error("Error in PUT /education:", error.message);
      return res.status(500).send("Server Error");
    }
  }
);

// @route   DELETE /api/profiles/education/:edu_id
// @desc    Delete education from profile
// @access  Private
router.delete("/education/:edu_id", auth, async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user.id });

    if (!profile) {
      return res.status(404).json({ msg: "Profile not found" });
    }

    profile.education = profile.education.filter(
      (edu) => edu._id.toString() !== req.params.edu_id
    );

    await profile.save();
    return res.json(profile);
  } catch (error) {
    console.error(error.message);
    return res.status(500).send(error.message);
  }
});

module.exports = router;
