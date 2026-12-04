import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'company'
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: 'ILS Software'
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ''
    },
    address: {
      type: String,
      trim: true,
      maxlength: 250,
      default: ''
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: ''
    },
    tagline: {
      type: String,
      trim: true,
      maxlength: 180,
      default: ''
    }
  },
  { timestamps: true, versionKey: false }
);

export default mongoose.model('SystemSettings', systemSettingsSchema);
