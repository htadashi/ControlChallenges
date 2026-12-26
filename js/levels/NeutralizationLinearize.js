'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.NeutralizationLinearize = function()
{
    this.name = "NeutralizationLinearize";
    this.title = "pH Neutralization #2: Linearization";
    this.boilerPlateCode = "// Excess of base in the tank at a given pH [mmol/L].\n// This is the titration curve of this wastewater.\nfunction titration(pH)\n{\n  var buffer = 2;   // weak acid [mmol/L]\n  var pKa = 6.35;\n  return Math.pow(10, pH - 11)\n       - Math.pow(10, 3 - pH)\n       + buffer / (1 + Math.pow(10, pKa - pH));\n}\n\nvar integral = 0;\nfunction controlFunction(tank)\n{\n  // A PI controller for the pH. Does one gain fit both setpoints?\n  var delta_t = 0.02; // The simulation time step\n  var Kc = 0.15;\n  var Ti = 6;\n  \n  var error = tank.setpoint - tank.pH;\n  var valve = Kc * (error + integral / Ti);\n  if(valve > 0 && valve < 1) integral += delta_t * error;\n  return valve;\n}";
    this.sampleSolution = "// Excess of base in the tank at a given pH [mmol/L].\n// This is the titration curve of this wastewater.\nfunction titration(pH)\n{\n  var buffer = 2;   // weak acid [mmol/L]\n  var pKa = 6.35;\n  return Math.pow(10, pH - 11)\n       - Math.pow(10, 3 - pH)\n       + buffer / (1 + Math.pow(10, pKa - pH));\n}\n\nvar integral = 0;\nfunction controlFunction(tank)\n{\n  // Idea: Do not control the pH, control the excess of base.\n  // Each mmol of base changes it by the same amount, at any\n  // pH. So the process looks linear to the controller, and a\n  // single gain fits everywhere.\n  // This is called linearization by a change of variables.\n  \n  var delta_t = 0.02; // The simulation time step\n  var Kc = 0.4;\n  var Ti = 6;\n  \n  var error = titration(tank.setpoint) - titration(tank.pH);\n  var valve = Kc * (error + integral / Ti);\n  if(valve > 0 && valve < 1) integral += delta_t * error;\n  monitor('missing base', error);\n  return valve;\n}";
    this.difficultyRating = 3;
    this.description = "The setpoint now alternates between pH 6.5, where the titration curve is flat, and pH 9, where it is very steep. Keep the pH within 0.2 of each of the four setpoints for 5 minutes, and finish before the storage basin is full after 75 minutes. Never let the tank reach pH 11!<br/><br/>Your function sets the valve for the base, from 0 (closed) to 1 (fully open). The pH probe sits in a sample line and shows the pH with a delay of one minute. One second on the screen is one minute in the plant.<br/><br/>Hint: A gain that is right for pH 6.5 is far too high for pH 9. You know the titration curve of this wastewater. It is already in the editor. How could your controller use it?";
    this.model = new Models.Neutralization({buffer: 2, maxPH: 11, timeLimit: 75, timeWindow: 80, steps: [
        {setpoint: 6.5, acid: 5},
        {setpoint: 9, acid: 5},
        {setpoint: 6.5, acid: 5},
        {setpoint: 9, acid: 5}]});
}


Levels.NeutralizationLinearize.prototype.levelComplete = function(){return this.model.completed();}

Levels.NeutralizationLinearize.prototype.levelFailed = function(){return this.model.tooAlkaline() || this.model.basinFull();}

Levels.NeutralizationLinearize.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.NeutralizationLinearize.prototype.getSimulationTime = function() {return this.model.T;}

Levels.NeutralizationLinearize.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.NeutralizationLinearize.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
