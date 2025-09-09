import { body } from "express-validator";

 export const registerValidation = [
 body("name").notEmpty().withMessage("Name is required"),
 body("email").isEmail().withMessage("Valid email required"),
 body("password").isLength({ min: 6 }).withMessage("Min 6 chars"),
 body("role").isIn(["investor", "entrepreneur"]).withMessage("Invalid role")
 ];

 export const loginValidation = [
body("email").isEmail().withMessage("Valid email required"),
 body("password").notEmpty().withMessage("Password is required")
 ];
 
 export const profileUpdateValidation = [
 body("profile").optional().isObject(),
 body("profile.bio").optional().isString(),
 body("profile.company").optional().isString(),
 body("profile.location").optional().isString(),
 body("profile.website").optional().isString()
 ];