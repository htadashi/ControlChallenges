'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.ReactorStabilize = function()
{
    this.name = "ReactorStabilize";
    this.title = "Chemical Reactor #1: Stabilize";
    this.boilerPlateCode = "function controlFunction(reactor)\n{\n  // Returns the desired coolant temperature, 5 to 60 C.\n  // At 27 C the cooling removes exactly the heat that\n  // the reaction produces at 77 C. Is that enough?\n  return 27;\n}";
    this.sampleSolution = "var integral = 0;\nfunction controlFunction(reactor)\n{\n  // A hotter reaction runs faster and produces more heat,\n  // which makes it even hotter. The controller has to\n  // remove heat faster than the reaction adds it.\n  // An unstable process needs a MINIMUM controller gain.\n  // Try Kc = 1 to see what happens below that.\n  // The integral must be slow, because it acts late and\n  // makes the loop less stable.\n  \n  var delta_t = 0.02; // The simulation time step\n  var Kc = 6;\n  var Ti = 20;\n  \n  var error = reactor.temperature - reactor.setpoint;\n  var coolant = 27 - Kc * (error + integral / Ti);\n  if(coolant > 5 && coolant < 60) integral += delta_t * error;\n  monitor('error', error);\n  return coolant;\n}";
    this.difficultyRating = 2;
    this.description = "The reaction in this tank produces heat, and it runs faster when it is hotter. Keep the reactor within 1 \u00b0C of 77 \u00b0C for 5 minutes. Then the feed temperature changes, twice in total, and you have to do it again each time. Do not let the reactor reach 110 \u00b0C (thermal runaway) or cool down to 60 \u00b0C (the reaction dies).<br/><br/>Your function sets the temperature of the coolant, from 5 to 60 \u00b0C. One second on the screen is one minute in the plant. <br/><br/>Hint: With constant cooling this operating point is unstable, like an inverted pendulum. Run the code in the editor to see it.";
    this.model = new Models.Reactor({temperature: 80, jacketLag: 1, minTemp: 60, feedTempSteps: [77, 82, 72]});
}


Levels.ReactorStabilize.prototype.levelComplete = function(){return this.model.completed();}

Levels.ReactorStabilize.prototype.levelFailed = function(){return this.model.runaway() || this.model.extinct();}

Levels.ReactorStabilize.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.ReactorStabilize.prototype.getSimulationTime = function() {return this.model.T;}

Levels.ReactorStabilize.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.ReactorStabilize.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
