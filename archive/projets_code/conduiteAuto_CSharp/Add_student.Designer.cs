namespace ado_autoecole
{
    partial class Add_student
    {
        /// <summary>
        /// Required designer variable.
        /// </summary>
        private System.ComponentModel.IContainer components = null;

        /// <summary>
        /// Clean up any resources being used.
        /// </summary>
        /// <param name="disposing">true if managed resources should be disposed; otherwise, false.</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows Form Designer generated code

        /// <summary>
        /// Required method for Designer support - do not modify
        /// the contents of this method with the code editor.
        /// </summary>
        private void InitializeComponent()
        {
            this.button1 = new System.Windows.Forms.Button();
            this.submit = new System.Windows.Forms.Button();
            this.label8 = new System.Windows.Forms.Label();
            this.label7 = new System.Windows.Forms.Label();
            this.label6 = new System.Windows.Forms.Label();
            this.label5 = new System.Windows.Forms.Label();
            this.inscription = new System.Windows.Forms.DateTimePicker();
            this.naissance = new System.Windows.Forms.DateTimePicker();
            this.label4 = new System.Windows.Forms.Label();
            this.ville = new System.Windows.Forms.TextBox();
            this.rue = new System.Windows.Forms.TextBox();
            this.label3 = new System.Windows.Forms.Label();
            this.prenom = new System.Windows.Forms.TextBox();
            this.label2 = new System.Windows.Forms.Label();
            this.label1 = new System.Windows.Forms.Label();
            this.nom = new System.Windows.Forms.TextBox();
            this.add_student_radio = new System.Windows.Forms.RadioButton();
            this.update_studentradio = new System.Windows.Forms.RadioButton();
            this.update_student_combo = new System.Windows.Forms.ComboBox();
            this.code_postal = new System.Windows.Forms.MaskedTextBox();
            this.heure_conduite = new System.Windows.Forms.NumericUpDown();
            this.label_select_student = new System.Windows.Forms.Label();
            this.delet_button = new System.Windows.Forms.RadioButton();
            ((System.ComponentModel.ISupportInitialize)(this.heure_conduite)).BeginInit();
            this.SuspendLayout();
            // 
            // button1
            // 
            this.button1.Location = new System.Drawing.Point(13, 13);
            this.button1.Name = "button1";
            this.button1.Size = new System.Drawing.Size(94, 23);
            this.button1.TabIndex = 0;
            this.button1.Text = "Ajouter Wagner";
            this.button1.UseVisualStyleBackColor = true;
            this.button1.Click += new System.EventHandler(this.button1_Click);
            // 
            // submit
            // 
            this.submit.Location = new System.Drawing.Point(13, 387);
            this.submit.Name = "submit";
            this.submit.Size = new System.Drawing.Size(152, 23);
            this.submit.TabIndex = 16;
            this.submit.Text = "Ajouter l\'eleve";
            this.submit.UseVisualStyleBackColor = true;
            this.submit.Click += new System.EventHandler(this.submit_Click);
            // 
            // label8
            // 
            this.label8.AutoSize = true;
            this.label8.Location = new System.Drawing.Point(329, 261);
            this.label8.Name = "label8";
            this.label8.Size = new System.Drawing.Size(139, 13);
            this.label8.TabIndex = 14;
            this.label8.Text = "Nombre heure de conduite :";
            // 
            // label7
            // 
            this.label7.AutoSize = true;
            this.label7.Location = new System.Drawing.Point(223, 261);
            this.label7.Name = "label7";
            this.label7.Size = new System.Drawing.Size(68, 13);
            this.label7.TabIndex = 12;
            this.label7.Text = "code postal :";
            // 
            // label6
            // 
            this.label6.AutoSize = true;
            this.label6.Location = new System.Drawing.Point(116, 261);
            this.label6.Name = "label6";
            this.label6.Size = new System.Drawing.Size(32, 13);
            this.label6.TabIndex = 11;
            this.label6.Text = "Ville :";
            // 
            // label5
            // 
            this.label5.AutoSize = true;
            this.label5.Location = new System.Drawing.Point(10, 261);
            this.label5.Name = "label5";
            this.label5.Size = new System.Drawing.Size(33, 13);
            this.label5.TabIndex = 10;
            this.label5.Text = "Rue :";
            // 
            // inscription
            // 
            this.inscription.Location = new System.Drawing.Point(432, 204);
            this.inscription.Name = "inscription";
            this.inscription.Size = new System.Drawing.Size(200, 20);
            this.inscription.TabIndex = 9;
            this.inscription.ValueChanged += new System.EventHandler(this.inscription_ValueChanged);
            // 
            // naissance
            // 
            this.naissance.Location = new System.Drawing.Point(226, 203);
            this.naissance.Name = "naissance";
            this.naissance.Size = new System.Drawing.Size(200, 20);
            this.naissance.TabIndex = 8;
            this.naissance.Value = new System.DateTime(2026, 4, 30, 7, 56, 23, 0);
            this.naissance.ValueChanged += new System.EventHandler(this.naissance_ValueChanged);
            // 
            // label4
            // 
            this.label4.AutoSize = true;
            this.label4.Location = new System.Drawing.Point(429, 188);
            this.label4.Name = "label4";
            this.label4.Size = new System.Drawing.Size(86, 13);
            this.label4.TabIndex = 7;
            this.label4.Text = "Date inscription :";
            // 
            // ville
            // 
            this.ville.Location = new System.Drawing.Point(119, 277);
            this.ville.Name = "ville";
            this.ville.Size = new System.Drawing.Size(100, 20);
            this.ville.TabIndex = 6;
            this.ville.Enter += new System.EventHandler(this.ville_Enter);
            this.ville.Validated += new System.EventHandler(this.ville_Validated);
            // 
            // rue
            // 
            this.rue.Location = new System.Drawing.Point(13, 277);
            this.rue.Name = "rue";
            this.rue.Size = new System.Drawing.Size(100, 20);
            this.rue.TabIndex = 5;
            this.rue.Enter += new System.EventHandler(this.rue_Enter);
            this.rue.Validated += new System.EventHandler(this.rue_Validated);
            // 
            // label3
            // 
            this.label3.AutoSize = true;
            this.label3.Location = new System.Drawing.Point(222, 188);
            this.label3.Name = "label3";
            this.label3.Size = new System.Drawing.Size(102, 13);
            this.label3.TabIndex = 4;
            this.label3.Text = "Date de naissance :";
            // 
            // prenom
            // 
            this.prenom.Location = new System.Drawing.Point(119, 204);
            this.prenom.Name = "prenom";
            this.prenom.Size = new System.Drawing.Size(100, 20);
            this.prenom.TabIndex = 3;
            this.prenom.Enter += new System.EventHandler(this.prenom_Enter);
            this.prenom.Validated += new System.EventHandler(this.prenom_Validated);
            // 
            // label2
            // 
            this.label2.AutoSize = true;
            this.label2.Location = new System.Drawing.Point(116, 188);
            this.label2.Name = "label2";
            this.label2.Size = new System.Drawing.Size(49, 13);
            this.label2.TabIndex = 2;
            this.label2.Text = "Prénom :";
            // 
            // label1
            // 
            this.label1.AutoSize = true;
            this.label1.Location = new System.Drawing.Point(10, 188);
            this.label1.Name = "label1";
            this.label1.Size = new System.Drawing.Size(35, 13);
            this.label1.TabIndex = 1;
            this.label1.Text = "Nom :";
            // 
            // nom
            // 
            this.nom.Location = new System.Drawing.Point(13, 204);
            this.nom.Name = "nom";
            this.nom.Size = new System.Drawing.Size(100, 20);
            this.nom.TabIndex = 0;
            this.nom.Enter += new System.EventHandler(this.nom_Enter);
            this.nom.Validated += new System.EventHandler(this.nom_Validated);
            // 
            // add_student_radio
            // 
            this.add_student_radio.AutoSize = true;
            this.add_student_radio.Checked = true;
            this.add_student_radio.Location = new System.Drawing.Point(12, 58);
            this.add_student_radio.Name = "add_student_radio";
            this.add_student_radio.Size = new System.Drawing.Size(102, 17);
            this.add_student_radio.TabIndex = 18;
            this.add_student_radio.TabStop = true;
            this.add_student_radio.Text = "Ajouter un eleve";
            this.add_student_radio.UseVisualStyleBackColor = true;
            this.add_student_radio.Click += new System.EventHandler(this.add_student_radio_Click);
            // 
            // update_studentradio
            // 
            this.update_studentradio.AutoSize = true;
            this.update_studentradio.Location = new System.Drawing.Point(12, 81);
            this.update_studentradio.Name = "update_studentradio";
            this.update_studentradio.Size = new System.Drawing.Size(105, 17);
            this.update_studentradio.TabIndex = 19;
            this.update_studentradio.Text = "modifier un eleve";
            this.update_studentradio.UseVisualStyleBackColor = true;
            this.update_studentradio.Click += new System.EventHandler(this.update_studentradio_Click);
            // 
            // update_student_combo
            // 
            this.update_student_combo.FormattingEnabled = true;
            this.update_student_combo.Items.AddRange(new object[] {
            "slectionner un utilisateur"});
            this.update_student_combo.Location = new System.Drawing.Point(13, 164);
            this.update_student_combo.Name = "update_student_combo";
            this.update_student_combo.Size = new System.Drawing.Size(314, 21);
            this.update_student_combo.TabIndex = 20;
            this.update_student_combo.Visible = false;
            this.update_student_combo.SelectedIndexChanged += new System.EventHandler(this.update_student_combo_SelectedIndexChanged);
            // 
            // code_postal
            // 
            this.code_postal.Location = new System.Drawing.Point(226, 277);
            this.code_postal.Mask = "00000";
            this.code_postal.Name = "code_postal";
            this.code_postal.Size = new System.Drawing.Size(100, 20);
            this.code_postal.TabIndex = 21;
            this.code_postal.Enter += new System.EventHandler(this.code_postal_Enter);
            this.code_postal.Validated += new System.EventHandler(this.code_postal_Validated);
            // 
            // heure_conduite
            // 
            this.heure_conduite.Location = new System.Drawing.Point(333, 276);
            this.heure_conduite.Name = "heure_conduite";
            this.heure_conduite.Size = new System.Drawing.Size(135, 20);
            this.heure_conduite.TabIndex = 22;
            // 
            // label_select_student
            // 
            this.label_select_student.AutoSize = true;
            this.label_select_student.Location = new System.Drawing.Point(14, 145);
            this.label_select_student.Name = "label_select_student";
            this.label_select_student.Size = new System.Drawing.Size(114, 13);
            this.label_select_student.TabIndex = 23;
            this.label_select_student.Text = "selectionner un eleve :";
            this.label_select_student.Visible = false;
            // 
            // delet_button
            // 
            this.delet_button.AutoSize = true;
            this.delet_button.Location = new System.Drawing.Point(13, 105);
            this.delet_button.Name = "delet_button";
            this.delet_button.Size = new System.Drawing.Size(72, 17);
            this.delet_button.TabIndex = 24;
            this.delet_button.TabStop = true;
            this.delet_button.Text = "Supprimer";
            this.delet_button.UseVisualStyleBackColor = true;
            this.delet_button.CheckedChanged += new System.EventHandler(this.delete_radio_CheckedChanged);
            // 
            // Add_student
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(6F, 13F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.ClientSize = new System.Drawing.Size(800, 450);
            this.Controls.Add(this.delet_button);
            this.Controls.Add(this.label_select_student);
            this.Controls.Add(this.heure_conduite);
            this.Controls.Add(this.code_postal);
            this.Controls.Add(this.update_student_combo);
            this.Controls.Add(this.update_studentradio);
            this.Controls.Add(this.add_student_radio);
            this.Controls.Add(this.submit);
            this.Controls.Add(this.button1);
            this.Controls.Add(this.label8);
            this.Controls.Add(this.nom);
            this.Controls.Add(this.label1);
            this.Controls.Add(this.label7);
            this.Controls.Add(this.label2);
            this.Controls.Add(this.label6);
            this.Controls.Add(this.prenom);
            this.Controls.Add(this.label5);
            this.Controls.Add(this.label3);
            this.Controls.Add(this.inscription);
            this.Controls.Add(this.rue);
            this.Controls.Add(this.naissance);
            this.Controls.Add(this.ville);
            this.Controls.Add(this.label4);
            this.Name = "Add_student";
            this.Text = "Ajouter un eleve";
            this.FormClosing += new System.Windows.Forms.FormClosingEventHandler(this.Add_student_FormClosing);
            this.Load += new System.EventHandler(this.Add_student_Load);
            ((System.ComponentModel.ISupportInitialize)(this.heure_conduite)).EndInit();
            this.ResumeLayout(false);
            this.PerformLayout();

        }

        #endregion

        private System.Windows.Forms.Button button1;
        private System.Windows.Forms.TextBox prenom;
        private System.Windows.Forms.Label label2;
        private System.Windows.Forms.Label label1;
        private System.Windows.Forms.TextBox nom;
        private System.Windows.Forms.Label label5;
        private System.Windows.Forms.DateTimePicker inscription;
        private System.Windows.Forms.DateTimePicker naissance;
        private System.Windows.Forms.Label label4;
        private System.Windows.Forms.TextBox ville;
        private System.Windows.Forms.TextBox rue;
        private System.Windows.Forms.Label label3;
        private System.Windows.Forms.Label label7;
        private System.Windows.Forms.Label label6;
        private System.Windows.Forms.Label label8;
        private System.Windows.Forms.Button submit;
        private System.Windows.Forms.RadioButton add_student_radio;
        private System.Windows.Forms.RadioButton update_studentradio;
        private System.Windows.Forms.ComboBox update_student_combo;
        private System.Windows.Forms.MaskedTextBox code_postal;
        private System.Windows.Forms.NumericUpDown heure_conduite;
        private System.Windows.Forms.Label label_select_student;
        private System.Windows.Forms.RadioButton delet_button;
    }
}