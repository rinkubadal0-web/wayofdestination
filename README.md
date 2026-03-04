# REACH CAB THE WAY OF DESTINATION 
        
i need taxi bidding system app where driver can post duty and driver can pick duty jese agr kisi driver ke pass koi duty hogi extra then he will post duty in app like he first select car which car need sedan suv innova any other these type admin will create type of cars sedan suv innova temu or any other maan lo he select car sedan then time then date then pick location city and address then drop location city address then amount total collection 3500 driver earn 3000 different amount 500 this is commission of driver how post duty if another driver do not agree with amount he can give his offer like driver 3000 but he fill 3200 and this cash commission will 300 if another driver want then can accept his offer and also driver will show distance of between him and pick location and also pick location between drop location he is owner also car owner can add cabs and driver and own ownership owner must show available duty he can also give offer with selected driver and car if another one accept his offer then duty automatically show the driver which details select by owner he can change driver and car after accepted duty between ride also one way or round trip or tour if round trip then he has option pick location city and address then destination city and address and drop location city he must has option of add stop minimum 10 stop can add in ride wallet amount will decide by admin minimum amount in wallet for give offer and for commission amount will deduct when accept duty and if another driver 
* car type sedan suv innova temu or any other 
* ride type one way or round trip or tour 
* option to add stop minimum 10 stop 
* wallet amount will decide by admin 
* minimum amount in wallet for give offer 
* commission amount will deduct when accept duty

Made with Floot.

# Instructions

For security reasons, the `env.json` file is not pre-populated — you will need to generate or retrieve the values yourself.  

For **JWT secrets**, generate a value with:  

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then paste the generated value into the appropriate field.  

For the **Floot Database**, download your database content as a pg_dump from the cog icon in the database view (right pane -> data -> floot data base -> cog icon on the left of the name), upload it to your own PostgreSQL database, and then fill in the connection string value.  

**Note:** Floot OAuth will not work in self-hosted environments.  

For other external services, retrieve your API keys and fill in the corresponding values.  

Once everything is configured, you can build and start the service with:  

```
npm install -g pnpm
pnpm install
pnpm vite build
pnpm tsx server.ts
```
