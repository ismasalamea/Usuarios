import mongoose from 'mongoose';

const officeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30
    }
  },
  { timestamps: true }
);

officeSchema.index({ name: 1 });

export default mongoose.model('Office', officeSchema);
