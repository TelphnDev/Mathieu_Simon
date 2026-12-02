namespace ado_autoecole
{
    partial class Form1
    {
        /// <summary>
        /// Variable nécessaire au concepteur.
        /// </summary>
        private System.ComponentModel.IContainer components = null;

        /// <summary>
        /// Nettoyage des ressources utilisées.
        /// </summary>
        /// <param name="disposing">true si les ressources managées doivent être supprimées ; sinon, false.</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Code généré par le Concepteur Windows Form

        /// <summary>
        /// Méthode requise pour la prise en charge du concepteur - ne modifiez pas
        /// le contenu de cette méthode avec l'éditeur de code.
        /// </summary>
        private void InitializeComponent()
        {
            this.nbr_eleve = new System.Windows.Forms.Button();
            this.get_eleve_txt = new System.Windows.Forms.Button();
            this.get_eleve_select = new System.Windows.Forms.Button();
            this.get_eleve_combo = new System.Windows.Forms.Button();
            this.listBox1 = new System.Windows.Forms.ListBox();
            this.comboBox1 = new System.Windows.Forms.ComboBox();
            this.dataGridView1 = new System.Windows.Forms.DataGridView();
            this.add_student = new System.Windows.Forms.Button();
            this.label1 = new System.Windows.Forms.Label();
            ((System.ComponentModel.ISupportInitialize)(this.dataGridView1)).BeginInit();
            this.SuspendLayout();
            // 
            // nbr_eleve
            // 
            this.nbr_eleve.Location = new System.Drawing.Point(25, 22);
            this.nbr_eleve.Name = "nbr_eleve";
            this.nbr_eleve.Size = new System.Drawing.Size(71, 47);
            this.nbr_eleve.TabIndex = 0;
            this.nbr_eleve.Text = "Nombre\r\nd\'élèves";
            this.nbr_eleve.UseVisualStyleBackColor = true;
            this.nbr_eleve.Click += new System.EventHandler(this.nbr_eleve_Click);
            // 
            // get_eleve_txt
            // 
            this.get_eleve_txt.Location = new System.Drawing.Point(25, 152);
            this.get_eleve_txt.Name = "get_eleve_txt";
            this.get_eleve_txt.Size = new System.Drawing.Size(105, 23);
            this.get_eleve_txt.TabIndex = 1;
            this.get_eleve_txt.Text = "voir les eleves";
            this.get_eleve_txt.UseVisualStyleBackColor = true;
            this.get_eleve_txt.Click += new System.EventHandler(this.get_eleve_txt_Click);
            // 
            // get_eleve_select
            // 
            this.get_eleve_select.Location = new System.Drawing.Point(311, 152);
            this.get_eleve_select.Name = "get_eleve_select";
            this.get_eleve_select.Size = new System.Drawing.Size(108, 23);
            this.get_eleve_select.TabIndex = 2;
            this.get_eleve_select.Text = "voir les eleves";
            this.get_eleve_select.UseVisualStyleBackColor = true;
            this.get_eleve_select.Click += new System.EventHandler(this.get_eleve_select_Click);
            // 
            // get_eleve_combo
            // 
            this.get_eleve_combo.Location = new System.Drawing.Point(548, 152);
            this.get_eleve_combo.Name = "get_eleve_combo";
            this.get_eleve_combo.Size = new System.Drawing.Size(107, 23);
            this.get_eleve_combo.TabIndex = 3;
            this.get_eleve_combo.Text = "voir les eleves";
            this.get_eleve_combo.UseVisualStyleBackColor = true;
            this.get_eleve_combo.Click += new System.EventHandler(this.get_eleve_combo_Click);
            // 
            // listBox1
            // 
            this.listBox1.FormattingEnabled = true;
            this.listBox1.Location = new System.Drawing.Point(25, 190);
            this.listBox1.Name = "listBox1";
            this.listBox1.Size = new System.Drawing.Size(120, 95);
            this.listBox1.TabIndex = 4;
            // 
            // comboBox1
            // 
            this.comboBox1.FormattingEnabled = true;
            this.comboBox1.Location = new System.Drawing.Point(311, 190);
            this.comboBox1.Name = "comboBox1";
            this.comboBox1.Size = new System.Drawing.Size(121, 21);
            this.comboBox1.TabIndex = 5;
            // 
            // dataGridView1
            // 
            this.dataGridView1.ColumnHeadersHeightSizeMode = System.Windows.Forms.DataGridViewColumnHeadersHeightSizeMode.AutoSize;
            this.dataGridView1.Location = new System.Drawing.Point(548, 190);
            this.dataGridView1.Name = "dataGridView1";
            this.dataGridView1.Size = new System.Drawing.Size(240, 150);
            this.dataGridView1.TabIndex = 6;
            // 
            // add_student
            // 
            this.add_student.Location = new System.Drawing.Point(25, 403);
            this.add_student.Name = "add_student";
            this.add_student.Size = new System.Drawing.Size(120, 23);
            this.add_student.TabIndex = 7;
            this.add_student.Text = "Ajouter un eleves";
            this.add_student.UseVisualStyleBackColor = true;
            this.add_student.Click += new System.EventHandler(this.add_student_Click);
            // 
            // label1
            // 
            this.label1.AutoSize = true;
            this.label1.Location = new System.Drawing.Point(34, 107);
            this.label1.Name = "label1";
            this.label1.Size = new System.Drawing.Size(0, 13);
            this.label1.TabIndex = 8;
            // 
            // Form1
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(6F, 13F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.ClientSize = new System.Drawing.Size(800, 450);
            this.Controls.Add(this.label1);
            this.Controls.Add(this.add_student);
            this.Controls.Add(this.dataGridView1);
            this.Controls.Add(this.comboBox1);
            this.Controls.Add(this.listBox1);
            this.Controls.Add(this.get_eleve_combo);
            this.Controls.Add(this.get_eleve_select);
            this.Controls.Add(this.get_eleve_txt);
            this.Controls.Add(this.nbr_eleve);
            this.Name = "Form1";
            this.Text = "Les eleve";
            this.FormClosing += new System.Windows.Forms.FormClosingEventHandler(this.Form1_FormClosing);
            this.Load += new System.EventHandler(this.Form1_Load_1);
            ((System.ComponentModel.ISupportInitialize)(this.dataGridView1)).EndInit();
            this.ResumeLayout(false);
            this.PerformLayout();

        }

        #endregion

        private System.Windows.Forms.Button nbr_eleve;
        private System.Windows.Forms.Button get_eleve_txt;
        private System.Windows.Forms.Button get_eleve_select;
        private System.Windows.Forms.Button get_eleve_combo;
        private System.Windows.Forms.ListBox listBox1;
        private System.Windows.Forms.ComboBox comboBox1;
        private System.Windows.Forms.DataGridView dataGridView1;
        private System.Windows.Forms.Button add_student;
        private System.Windows.Forms.Label label1;
    }
}

