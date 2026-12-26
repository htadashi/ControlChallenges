'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.NeutralizationSetpoint = function()
{
    this.name = "NeutralizationSetpoint";
    this.title = "pH Neutralization #1: Titration Curve";
    this.boilerPlateCode = "function controlFunction(tank)\n{\n  // 0 = no base, 1 = base valve fully open\n  // Try 0.50, 0.55, 0.60 and 0.65, and compare the\n  // pH values at which the tank settles.\n  return 0.5;\n}";
    this.sampleSolution = "var integral = 0;\nfunction controlFunction(tank)\n{\n  // Near the setpoint the titration curve is steep: a tiny\n  // change of the valve causes a large change of the pH.\n  // The controller gain has to be small enough for the\n  // steep part. Try Kc = 1.2 to see what happens otherwise.\n  // The price is a slow response where the curve is flat.\n  \n  var delta_t = 0.02; // The simulation time step\n  var Kc = 0.15;\n  var Ti = 6;\n  \n  var error = tank.setpoint - tank.pH;\n  var valve = Kc * (error + integral / Ti);\n  if(valve > 0 && valve < 1) integral += delta_t * error;\n  monitor('error', error);\n  return valve;\n}";
    this.difficultyRating = 2;
    this.description = "Neutralize the acidic wastewater. Keep the pH within 0.2 of the setpoint (pH 7) for 5 minutes. Then the wastewater gets more acidic, and later less acidic again, and you have to do it again each time. Never let the tank reach pH 10!<br/><br/>Your function sets the valve for the base, from 0 (closed) to 1 (fully open). The pH probe sits in a sample line and shows the pH with a delay of one minute. One second on the screen is one minute in the plant.<br/><br/>Hint: The small plot next to the tank is the titration curve. The dot shows the present state of the tank. Watch how fast it moves in the flat and in the steep part.";
    this.model = new Models.Neutralization({buffer: 1, steps: [
        {setpoint: 7, acid: 5},
        {setpoint: 7, acid: 6},
        {setpoint: 7, acid: 5}]});
}


Levels.NeutralizationSetpoint.prototype.levelComplete = function(){return this.model.completed();}

Levels.NeutralizationSetpoint.prototype.levelFailed = function(){return this.model.tooAlkaline() || this.model.basinFull();}

Levels.NeutralizationSetpoint.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.NeutralizationSetpoint.prototype.getSimulationTime = function() {return this.model.T;}

Levels.NeutralizationSetpoint.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.NeutralizationSetpoint.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
