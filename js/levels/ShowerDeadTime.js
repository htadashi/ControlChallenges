'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.ShowerDeadTime = function()
{
    this.name = "ShowerDeadTime";
    this.title = "Shower #1: Dead Time";
    this.boilerPlateCode = "function controlFunction(shower)\n{\n  // 0 = only cold water, 1 = only hot water\n  // This is a step test: The valve is moved once and then\n  // left alone. Watch how the temperature responds.\n  if(shower.T < 5) return 0;\n  return 0.4;\n}";
    this.sampleSolution = "// The step test shows three numbers:\nvar gain = 50;     // temperature change / valve change [C]\nvar lag = 4;       // time to reach 63% of the change, once it starts [s]\nvar deadTime = 3;  // time until anything happens at all [s]\n\nvar integral = 0;\nfunction controlFunction(shower)\n{\n  // Idea: Calculate the PI settings from the step test.\n  // This tuning rule is called 'IMC' or 'lambda tuning'.\n  // The longer the dead time, the smaller the gain has to\n  // be. An impatient controller keeps opening the valve\n  // before it can see what it has already done.\n  \n  var lambda = deadTime; // smaller = faster, but less stable\n  var Kc = lag / (gain * (lambda + deadTime));\n  var Ti = lag;\n  \n  var delta_t = 0.02; // The simulation time step\n  var error = shower.setpoint - shower.temperature;\n  var valve = Kc * (error + integral / Ti);\n  if(valve > 0 && valve < 1) integral += delta_t * error;\n  monitor('error', error);\n  return valve;\n}";
    this.difficultyRating = 2;
    this.description = "Keep the shower within 1 \u00b0C of the setpoint for 5 seconds. Then the hot water supply gets colder, and later warmer again, and you have to do it again each time. Never let the shower reach 48 \u00b0C!<br/><br/>Your function sets the mixing valve, from 0 (only cold water) to 1 (only hot water). The water needs some time to flow from the valve to the shower head. This is called dead time.<br/><br/>Hint: The code in the editor performs a step test. Run it first and read three numbers from the plot: How long does it take until the temperature starts to change? How long does the change take? How large is it, compared to the change of the valve?";
    this.model = new Models.Shower({deadTime: 3, lag: 4, steps: [
        {setpoint: 38, hotTemp: 60},
        {setpoint: 38, hotTemp: 50},
        {setpoint: 38, hotTemp: 60}]});
}


Levels.ShowerDeadTime.prototype.levelComplete = function(){return this.model.completed();}

Levels.ShowerDeadTime.prototype.levelFailed = function(){return this.model.tooHot() || this.model.boilerEmpty();}

Levels.ShowerDeadTime.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.ShowerDeadTime.prototype.getSimulationTime = function() {return this.model.T;}

Levels.ShowerDeadTime.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.ShowerDeadTime.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
