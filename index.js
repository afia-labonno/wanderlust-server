const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require('jose-cjs');
dotenv.config();

const uri = process.env.MONGODB_URI;
const PORT = process.env.PORT || 5000 ;
const app = express();
app.use(cors());
app.use(express.json())


const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

const JWKS = createRemoteJWKSet(
  new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
)

//middleware function
const verifyToken =  async(req, res, next)=>{
  const authHeader = req?.headers.authorization
  if(!authHeader){
    return res.status(401).json({
      message: "Unauthorized access! Login to your account"
    })
  }
  const token = authHeader.split(" ")[1]
    if(!token){
    return res.status(401).json({
      message: "Unauthorized access! Login to your account"
    })
  }
// console.log(token); 

  try{
    const {payload} = await jwtVerify(token, JWKS)
    console.log(payload);
    next() ;
  }
  catch{
    return res.status(403).json({
      message: "Forbidden"
    })
  }
} 


const run =async()=>{
  try {
    // await client.connect();

    const db = client.db('wanderlust')
    const destinationCollection =  await db.collection('destinations')
    const bookingCollection = await db.collection('bookings')

    //GET (read) API
    app.get('/destination', async(req, res)=>{
      const result = await destinationCollection.find().toArray()
      res.json(result);
    })
    
    //POST (create) API
    app.post('/destination', verifyToken, async(req, res)=>{
      const destinationData = req.body;
      console.log(destinationData);
      const result = await destinationCollection.insertOne(destinationData);

      res.json(result);
    })

    app.get('/destination/:id', verifyToken, async(req, res)=>{
      const {id} = req.params
      const result = await destinationCollection.findOne({_id: new ObjectId(id)})
      res.json(result)
    })

    //get booking data
    app.get('/booking/:userId', async(req, res)=>{
      const {userId} = req.params

      const result = await bookingCollection.find({userId:userId}).toArray()
      
      res.json(result);
    })

    // creating(inserting) booking info.
    app.post('/booking', verifyToken, async(req, res)=>{
      const bookingData = req.body;
      const result = await bookingCollection.insertOne(bookingData)

      res.json(result);
    });

    //delete booking Data
    app.delete('/booking/:bookingId', verifyToken, async(req, res)=>{
      const {bookingId} = req.params;
      const result = await bookingCollection.deleteOne({_id: new ObjectId(bookingId)})
      res.json(result);
    })

    app.patch("/destination/:id", async(req, res)=>{
      const {id} = req.params
      const updatedData = req.body

      const result = await destinationCollection.updateOne(
        {_id: new ObjectId(id)},
        {$set : updatedData}
      )
      res.json(result)
    })

    app.delete("/destination/:id", async(req, res)=>{
      const {id} = req.params
      const result = await destinationCollection.deleteOne({_id: new ObjectId(id)})
      res.json(result)
    })

    
    // await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res)=>{

    res.send("Server is running smooth!")

})

app.listen(PORT, ()=>{
    console.log(`Server running on port ${PORT}`);
})