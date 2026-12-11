const mongoose = require('mongoose');

//Schema with required information fields

const animalSchema = new mongoose.Schema({
    name: {
        type:String, 
        required: true
    },
    species: {
        type: String,
        required: true
    },
    breed_primary: {
        type: String,
        required: true        
    },
    age:{
        type: Number
    },
    sex:{
        type: String
    },
    adoption_status:{
        type: String,
        enum: ['available', 'in_process', 'adopted'],
        default: 'available'
    },
    adopted_by:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    accessed:{
        type: Date
    }
});

module.exports = mongoose.models.Animal || mongoose.model('Animal', animalSchema, 'animals');