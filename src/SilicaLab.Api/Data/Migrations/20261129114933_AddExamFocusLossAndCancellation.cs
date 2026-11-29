using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SilicaLab.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddExamFocusLossAndCancellation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "MaxFocusLosses",
                table: "Exams",
                type: "integer",
                nullable: false,
                defaultValue: 3);

            migrationBuilder.AddColumn<int>(
                name: "FocusLossCount",
                table: "ExamAttempts",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "MaxFocusLosses",
                table: "ExamAttempts",
                type: "integer",
                nullable: false,
                defaultValue: 3);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Exams_MaxFocusLosses",
                table: "Exams",
                sql: "\"MaxFocusLosses\" >= 1");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ExamAttempts_FocusLossCount",
                table: "ExamAttempts",
                sql: "\"FocusLossCount\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ExamAttempts_MaxFocusLosses",
                table: "ExamAttempts",
                sql: "\"MaxFocusLosses\" >= 1");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Exams_MaxFocusLosses",
                table: "Exams");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ExamAttempts_FocusLossCount",
                table: "ExamAttempts");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ExamAttempts_MaxFocusLosses",
                table: "ExamAttempts");

            migrationBuilder.DropColumn(
                name: "MaxFocusLosses",
                table: "Exams");

            migrationBuilder.DropColumn(
                name: "FocusLossCount",
                table: "ExamAttempts");

            migrationBuilder.DropColumn(
                name: "MaxFocusLosses",
                table: "ExamAttempts");
        }
    }
}
