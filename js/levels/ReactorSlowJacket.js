'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.ReactorSlowJacket = function()
{
    this.name = "ReactorSlowJacket";
    this.title = "Chemical Reactor #2: Slow Jacket";
    this.boilerPlateCode = "function controlFunction(reactor)\n{\n  // Returns the desired coolant temperature, 5 to 60 C.\n  // At 27 C the cooling removes exactly the heat that\n  // the reaction produces at 77 C. Is that enough?\n  return 27;\n}";
    this.sampleSolution = "var integral = 0;\nvar lastTemperature;\nfunction controlFunction(reactor)\n{\n  // The jacket responds slowly, so a PI controller always\n  // reacts too late. Idea: Look at how fast the temperature\n  // is changing, and start cooling while it is still\n  // rising. This is the derivative part of a PID controller.\n  \n  var delta_t = 0.02; // The simulation time step\n  var Kc = 8;\n  var Ti = 10;\n  var Td = 1;\n  \n  if(lastTemperature === undefined) lastTemperature = reactor.temperature;\n  var derivative = (reactor.temperature - lastTemperature) / delta_t;\n  lastTemperature = reactor.temperature;\n  \n  var error = reactor.temperature - reactor.setpoint;\n  var coolant = 27 - Kc * (error + integral / Ti + Td * derivative);\n  if(coolant > 5 && coolant < 60) integral += delta_t * error;\n  monitor('derivative', derivative);\n  return coolant;\n}";
    this.difficultyRating = 3;
    this.description = "The same reactor, but now the coolant in the jacket takes much longer to change its temperature. Keep the reactor within 1 \u00b0C of 77 \u00b0C for 5 minutes. Then the feed temperature changes, twice in total, and you have to do it again each time. Do not let the reactor reach 110 \u00b0C or cool down to 60 \u00b0C.<br/><br/>Your function sets the temperature of the coolant, from 5 to 60 \u00b0C. One second on the screen is one minute in the plant. <br/><br/>Hint: Try your controller from the previous level first. What information could help it to react earlier?";
    this.model = new Models.Reactor({temperature: 80, jacketLag: 2.5, minTemp: 60, feedTempSteps: [77, 82, 72]});
}


Levels.ReactorSlowJacket.prototype.levelComplete = function(){return this.model.completed();}

Levels.ReactorSlowJacket.prototype.levelFailed = function(){return this.model.runaway() || this.model.extinct();}

Levels.ReactorSlowJacket.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.ReactorSlowJacket.prototype.getSimulationTime = function() {return this.model.T;}

Levels.ReactorSlowJacket.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.ReactorSlowJacket.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
