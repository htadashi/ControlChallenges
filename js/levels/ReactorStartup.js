'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.ReactorStartup = function()
{
    this.name = "ReactorStartup";
    this.title = "Chemical Reactor #3: Start-up";
    this.boilerPlateCode = "function controlFunction(reactor)\n{\n  // Returns the desired coolant temperature, 5 to 60 C.\n  return 60;\n}";
    this.sampleSolution = "var integral = 0;\nvar ramp;\nfunction controlFunction(reactor)\n{\n  // The cold reactor is full of unreacted feed. If it is\n  // heated quickly, all of it ignites at once, and the\n  // coolant is too weak to stop that.\n  // Idea: Raise the setpoint slowly, so that the feed is\n  // used up along the way. This is called a setpoint ramp.\n  \n  var delta_t = 0.02; // The simulation time step\n  var rampRate = 1.5; // [C/min]\n  var Kc = 8;\n  var Ti = 10;\n  \n  if(ramp === undefined) ramp = reactor.temperature;\n  ramp = Math.min(reactor.setpoint, ramp + rampRate * delta_t);\n  monitor('ramp', ramp);\n  \n  var error = reactor.temperature - ramp;\n  var coolant = 27 - Kc * (error + integral / Ti);\n  if(coolant > 5 && coolant < 60) integral += delta_t * error;\n  return coolant;\n}";
    this.difficultyRating = 3;
    this.description = "Start the cold reactor. It is full of unreacted feed at 25 \u00b0C. Bring it to 77 \u00b0C without a thermal runaway (110 \u00b0C), and keep it within 1 \u00b0C of the setpoint for 5 minutes, before and after a change of the feed temperature. The jacket responds quickly again, as in the first level.<br/><br/>Your function sets the temperature of the coolant, from 5 to 60 \u00b0C. One second on the screen is one minute in the plant. <br/><br/>Hint: Watch the conversion while the reactor heats up. All feed that has not reacted yet is fuel.";
    this.model = new Models.Reactor({temperature: 25, concentration: 1, jacketLag: 1, timeWindow: 60, feedTempSteps: [77, 82]});
}


Levels.ReactorStartup.prototype.levelComplete = function(){return this.model.completed();}

Levels.ReactorStartup.prototype.levelFailed = function(){return this.model.runaway() || this.model.extinct();}

Levels.ReactorStartup.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.ReactorStartup.prototype.getSimulationTime = function() {return this.model.T;}

Levels.ReactorStartup.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.ReactorStartup.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
